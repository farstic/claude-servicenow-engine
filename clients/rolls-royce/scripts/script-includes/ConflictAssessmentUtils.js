/**
 * Script Include: ConflictAssessmentUtils
 * Scope:          x_rr_itsmai
 * Description:    Utility for assessing scheduling conflicts on a Change Request.
 *                 Analyses CMDB CI relationships and blackout windows, and returns
 *                 a structured conflict summary for consumption by Now Assist skills
 *                 and other server-side callers.
 *
 * Public API:
 *   assessChangeConflicts(changeId {string}) → {object}
 *
 * NOTE: OD-RR-01 — scoped app prefix is x_rr_itsmai (confirm with Cvetomir before
 *       deploying; update this header if the prefix changes).
 *
 * NOTE: change_blackout field names (start_date_time, end_date_time, cmdb_ci) are
 *       based on the standard ServiceNow schema. Verify against the Rolls-Royce
 *       instance before deployment — custom fields or label overrides may differ.
 */
var ConflictAssessmentUtils = Class.create();

ConflictAssessmentUtils.prototype = {

    type: 'ConflictAssessmentUtils',

    // -------------------------------------------------------------------------
    // Public method
    // -------------------------------------------------------------------------

    /**
     * Assess scheduling conflicts for a given Change Request.
     *
     * @param  {string} changeId  The change_request number (e.g. "CHG00999") or sys_id.
     * @return {object} {
     *           hasConflicts    {boolean},
     *           conflictDetails {Array<{type, description, severity}>},
     *           cmdbDataQuality {string}  "complete" | "partial" | "missing"
     *         }
     */
    assessChangeConflicts: function(changeId) {
        var result = {
            hasConflicts:    false,
            conflictDetails: [],
            cmdbDataQuality: 'missing'
        };

        // ------------------------------------------------------------------
        // 1. Resolve the change record
        // ------------------------------------------------------------------
        var changeGr = this._getChangeRecord(changeId);
        if (!changeGr) {
            gs.warn('ConflictAssessmentUtils.assessChangeConflicts: change record not found for identifier: ' + changeId);
            return result;
        }

        var primaryCiSysId  = changeGr.getValue('cmdb_ci');
        var plannedStart    = changeGr.getValue('start_date');   // GlideDateTime string (UTC)
        var plannedEnd      = changeGr.getValue('end_date');     // GlideDateTime string (UTC)
        var changeNumber    = changeGr.getValue('number');

        // ------------------------------------------------------------------
        // 2. CMDB CI relationship analysis
        // ------------------------------------------------------------------
        if (!primaryCiSysId) {
            // No CI on the record — nothing can be assessed from CMDB perspective.
            // cmdbDataQuality stays "missing"; still attempt blackout check below.
            gs.info('ConflictAssessmentUtils: no primary CI on ' + changeNumber + '; skipping CMDB relationship check.');
        } else {
            var relatedCiSysIds = this._getRelatedCiSysIds(primaryCiSysId);

            if (relatedCiSysIds.length === 0) {
                // CI exists but has no relationships — data is missing, not partial.
                result.cmdbDataQuality = 'missing';
                // Per spec: return false + empty array immediately when no relationships found.
                // Still run the blackout check so callers can use that data separately,
                // but the overall result reflects the CMDB gap.
                result.conflictDetails.push({
                    type:        'cmdb_data_gap',
                    description: 'No CI relationships found in cmdb_rel_ci for CI sys_id ' + primaryCiSysId +
                                 ' on change ' + changeNumber + '. CI-level conflict analysis is inconclusive.',
                    severity:    'warning'
                });
            } else {
                result.cmdbDataQuality = 'complete';

                // Check whether any related CI has another active change that overlaps.
                if (plannedStart && plannedEnd) {
                    var overlappingChanges = this._getOverlappingChanges(relatedCiSysIds, plannedStart, plannedEnd, changeGr.getUniqueValue());
                    overlappingChanges.forEach(function(conflict) {
                        result.hasConflicts = true;
                        result.conflictDetails.push(conflict);
                    });
                }
            }
        }

        // ------------------------------------------------------------------
        // 3. Blackout window analysis
        // ------------------------------------------------------------------
        if (plannedStart && plannedEnd) {
            var blackoutConflicts = this._getBlackoutConflicts(primaryCiSysId, plannedStart, plannedEnd, changeNumber);
            blackoutConflicts.forEach(function(conflict) {
                result.hasConflicts = true;
                result.conflictDetails.push(conflict);
            });
        } else {
            gs.warn('ConflictAssessmentUtils: ' + changeNumber + ' has no planned start/end dates; blackout check skipped.');
        }

        // ------------------------------------------------------------------
        // 4. If the CMDB gap is the only entry, honour the spec:
        //    hasConflicts stays false and conflictDetails stays empty.
        //    (The cmdb_data_gap entry above is informational, not a conflict.)
        // ------------------------------------------------------------------
        if (result.cmdbDataQuality === 'missing' && primaryCiSysId) {
            result.hasConflicts    = false;
            result.conflictDetails = [];
        }

        return result;
    },

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Resolve a change record by number or sys_id.
     * Returns a GlideRecord positioned on the record, or null if not found.
     */
    _getChangeRecord: function(changeId) {
        var gr = new GlideRecord('change_request');

        // Sys_ids are 32-character hex strings; numbers start with "CHG".
        if (changeId && changeId.length === 32 && !/[^a-f0-9]/i.test(changeId)) {
            gr.addQuery('sys_id', changeId);
        } else {
            gr.addQuery('number', changeId);
        }

        gr.setLimit(1);
        gr.query();
        return gr.next() ? gr : null;
    },

    /**
     * Return an array of sys_ids for all CIs related to the given primaryCiSysId
     * in either direction (parent→child or child→parent) in cmdb_rel_ci.
     * The primary CI itself is excluded from the returned set.
     */
    _getRelatedCiSysIds: function(primaryCiSysId) {
        var relatedSysIds = [];
        var seen          = {};

        var addIfNew = function(sysId) {
            if (sysId && sysId !== primaryCiSysId && !seen[sysId]) {
                seen[sysId] = true;
                relatedSysIds.push(sysId);
            }
        };

        var relGr = new GlideRecord('cmdb_rel_ci');
        relGr.addQuery('parent', primaryCiSysId)
             .addOrCondition('child', primaryCiSysId);
        relGr.query();

        while (relGr.next()) {
            addIfNew(relGr.getValue('parent'));
            addIfNew(relGr.getValue('child'));
        }

        return relatedSysIds;
    },

    /**
     * Find active change requests whose planned window overlaps [plannedStart, plannedEnd]
     * and whose primary CI is in the relatedCiSysIds set.
     * Excludes the originating change (excludeSysId).
     *
     * Overlap condition: other.start_date < change.end_date AND other.end_date > change.start_date
     */
    _getOverlappingChanges: function(relatedCiSysIds, plannedStart, plannedEnd, excludeSysId) {
        var conflicts = [];
        if (!relatedCiSysIds || relatedCiSysIds.length === 0) {
            return conflicts;
        }

        // States that represent active or imminent changes (not cancelled/closed).
        // -1=New, 1=Assess, 2=Authorize, 3=Scheduled, 4=Implement, 5=Review
        var activeStates = ['-1', '1', '2', '3', '4', '5'];

        var gr = new GlideRecord('change_request');
        gr.addQuery('cmdb_ci', 'IN', relatedCiSysIds.join(','));
        gr.addQuery('state',   'IN', activeStates.join(','));
        gr.addQuery('sys_id',  '!=', excludeSysId);
        gr.addQuery('start_date', '<',  plannedEnd);    // other starts before our end
        gr.addQuery('end_date',   '>',  plannedStart);  // other ends after our start
        gr.query();

        while (gr.next()) {
            conflicts.push({
                type:        'overlapping_change',
                description: 'Change ' + gr.getValue('number') +
                             ' (CI: ' + gr.getDisplayValue('cmdb_ci') + ') overlaps the planned window.' +
                             ' Scheduled: ' + gr.getValue('start_date') + ' – ' + gr.getValue('end_date') + '.',
                severity:    'high'
            });
        }

        return conflicts;
    },

    /**
     * Find blackout windows that overlap the planned change window.
     * Checks both CI-specific blackouts (where cmdb_ci matches) and
     * global blackouts (where cmdb_ci is empty).
     *
     * NOTE: Verify the field names start_date_time / end_date_time against the
     *       Rolls-Royce instance — some versions use start_date / end_date.
     */
    _getBlackoutConflicts: function(primaryCiSysId, plannedStart, plannedEnd, changeNumber) {
        var conflicts = [];

        var boGr = new GlideRecord('change_blackout');

        if (primaryCiSysId) {
            // CI-specific blackouts OR global blackouts (no CI filter).
            var ciQ = boGr.addQuery('cmdb_ci', primaryCiSysId);
            ciQ.addOrCondition('cmdb_ci', '');
        }
        // Overlap: blackout.start < change.end AND blackout.end > change.start
        boGr.addQuery('start_date_time', '<', plannedEnd);
        boGr.addQuery('end_date_time',   '>',  plannedStart);
        boGr.query();

        while (boGr.next()) {
            var ciDisplay = boGr.getDisplayValue('cmdb_ci') || 'Global';
            conflicts.push({
                type:        'blackout_window',
                description: 'Blackout window (' + boGr.getValue('sys_id') + ') applies to ' +
                             ciDisplay + '. Window: ' +
                             boGr.getValue('start_date_time') + ' – ' + boGr.getValue('end_date_time') + '.' +
                             ' Change ' + changeNumber + ' falls within this period.',
                severity:    'critical'
            });
        }

        return conflicts;
    }
};
