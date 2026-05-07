/**
 * ATF Test Suite: ConflictAssessmentUtils
 * Scope:         x_rr_itsmai
 * Covers:        assessChangeConflicts(changeId)
 *
 * HOW TO DEPLOY
 * -------------
 * In ServiceNow ATF (sn_atf):
 *   1. Create a Test record: "x_rr_itsmai — ConflictAssessmentUtils"
 *   2. For each TC-* block below, add a "Server Script" test step.
 *      Copy the step body verbatim. The description comment names the step.
 *   3. The shared setUp / tearDown helpers are re-pasted into each step that
 *      needs them — ATF server script steps do not share scope.
 *
 * CONVENTIONS
 * -----------
 * - All test records are created with a distinctive prefix in their number/name
 *   fields so tearDown can find and delete them reliably.
 * - No sys_ids are hardcoded. All references are resolved by querying on
 *   deterministic field values set during setUp.
 * - A step PASSES when it completes without throwing. Use the helper
 *   _assert(condition, message) which throws on failure.
 *
 * NOTE: OD-RR-01 — scoped app prefix is x_rr_itsmai (confirm before deploying).
 */

// =============================================================================
// SHARED HELPERS  (paste into every step that calls setUp / tearDown)
// =============================================================================

var _ATF_TAG = 'ATF_CONFLICTUTILS_';   // prefix used on all test records

/** Throw with a clear message if condition is falsy. */
function _assert(condition, message) {
    if (!condition) {
        throw new Error('ASSERTION FAILED: ' + message);
    }
}

/** Assert strict equality with a readable diff on failure. */
function _assertEqual(actual, expected, label) {
    if (actual !== expected) {
        throw new Error('ASSERTION FAILED [' + label + ']: expected "' + expected + '" but got "' + actual + '"');
    }
}

/**
 * Create a minimal change_request record for testing.
 * Returns the GlideRecord (already inserted).
 *
 * @param {object} opts
 *   opts.ciSysId      {string|null}  primary CI sys_id (null = leave empty)
 *   opts.startDate    {string}       GlideDateTime-compatible UTC string
 *   opts.endDate      {string}       GlideDateTime-compatible UTC string
 *   opts.state        {string}       default "2" (Assess)
 */
function _createChange(opts) {
    opts = opts || {};
    var gr = new GlideRecord('change_request');
    gr.newRecord();
    gr.setValue('short_description', _ATF_TAG + 'test change');
    gr.setValue('state',             opts.state     || '2');
    gr.setValue('start_date',        opts.startDate || '2030-01-10 08:00:00');
    gr.setValue('end_date',          opts.endDate   || '2030-01-10 10:00:00');
    if (opts.ciSysId) {
        gr.setValue('cmdb_ci', opts.ciSysId);
    }
    gr.setValue('type', 'normal');
    gr.insert();
    _assert(gr.getUniqueValue(), 'change_request insert failed');
    return gr;
}

/**
 * Create a minimal cmdb_ci record for testing.
 * Returns the sys_id string.
 */
function _createCi(name) {
    var gr = new GlideRecord('cmdb_ci');
    gr.newRecord();
    gr.setValue('name',             _ATF_TAG + (name || 'CI'));
    gr.setValue('operational_status', '1');  // Operational
    gr.insert();
    _assert(gr.getUniqueValue(), 'cmdb_ci insert failed');
    return gr.getUniqueValue();
}

/**
 * Create a cmdb_rel_ci record linking parentSysId → childSysId.
 * Returns the GlideRecord.
 */
function _createCiRelationship(parentSysId, childSysId) {
    // Resolve the "Depends on::Used by" relationship type.
    var relTypeGr = new GlideRecord('cmdb_rel_type');
    relTypeGr.addQuery('name', 'Depends on::Used by');
    relTypeGr.setLimit(1);
    relTypeGr.query();
    _assert(relTypeGr.next(), 'cmdb_rel_type "Depends on::Used by" not found — verify relationship types on this instance');

    var gr = new GlideRecord('cmdb_rel_ci');
    gr.newRecord();
    gr.setValue('parent',   parentSysId);
    gr.setValue('child',    childSysId);
    gr.setValue('type',     relTypeGr.getUniqueValue());
    gr.insert();
    _assert(gr.getUniqueValue(), 'cmdb_rel_ci insert failed');
    return gr;
}

/**
 * Create a change_blackout record overlapping the given window.
 * Returns the GlideRecord.
 *
 * NOTE: Verify field names start_date_time / end_date_time against the
 *       Rolls-Royce instance before running — see ConflictAssessmentUtils.js note.
 */
function _createBlackout(ciSysId, startDateTime, endDateTime) {
    var gr = new GlideRecord('change_blackout');
    gr.newRecord();
    gr.setValue('short_description', _ATF_TAG + 'blackout');
    gr.setValue('start_date_time',   startDateTime || '2030-01-10 07:00:00');
    gr.setValue('end_date_time',     endDateTime   || '2030-01-10 09:00:00');
    if (ciSysId) {
        gr.setValue('cmdb_ci', ciSysId);
    }
    gr.insert();
    _assert(gr.getUniqueValue(), 'change_blackout insert failed');
    return gr;
}

/**
 * Delete all records tagged with _ATF_TAG to leave the instance clean.
 * Call at the end of every test step.
 */
function _tearDown() {
    var tables = [
        { table: 'change_blackout',  field: 'short_description' },
        { table: 'cmdb_rel_ci',      field: null },                // cleaned via CI cascade below
        { table: 'change_request',   field: 'short_description' }
    ];

    // change_blackout
    var boGr = new GlideRecord('change_blackout');
    boGr.addQuery('short_description', 'STARTSWITH', _ATF_TAG);
    boGr.deleteMultiple();

    // change_request
    var chgGr = new GlideRecord('change_request');
    chgGr.addQuery('short_description', 'STARTSWITH', _ATF_TAG);
    chgGr.query();
    while (chgGr.next()) {
        chgGr.deleteRecord();
    }

    // cmdb_ci + their cmdb_rel_ci records (relationships cascade on CI delete
    // in most instances, but explicitly clean up to be safe)
    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.addQuery('name', 'STARTSWITH', _ATF_TAG);
    ciGr.query();
    while (ciGr.next()) {
        var ciSysId = ciGr.getUniqueValue();

        var relGr = new GlideRecord('cmdb_rel_ci');
        relGr.addQuery('parent', ciSysId);
        relGr.addOrCondition('child', ciSysId);
        relGr.deleteMultiple();

        ciGr.deleteRecord();
    }
}


// =============================================================================
// TC-01  Happy path — CI with relationships, overlapping change detected
// Step description: "TC-01 — overlapping change conflict"
// =============================================================================
(function tc01_overlappingChange() {
    var primaryCiSysId, relatedCiSysId, changeGr, overlappingChangeGr, relGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId     = _createCi('PRIMARY');
        relatedCiSysId     = _createCi('RELATED');
        relGr              = _createCiRelationship(primaryCiSysId, relatedCiSysId);

        // The change under test: 08:00–10:00
        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-01-10 08:00:00',
            endDate:    '2030-01-10 10:00:00'
        });

        // Overlapping change on the related CI: 09:00–11:00 (overlaps by 1 hour)
        overlappingChangeGr = _createChange({
            ciSysId:    relatedCiSysId,
            startDate:  '2030-01-10 09:00:00',
            endDate:    '2030-01-10 11:00:00',
            state:      '3'  // Scheduled
        });

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'complete',    'cmdbDataQuality');
        _assertEqual(result.hasConflicts,     true,          'hasConflicts');
        _assert(Array.isArray(result.conflictDetails),       'conflictDetails is an array');
        _assert(result.conflictDetails.length >= 1,          'at least one conflict detail');

        var overlapEntries = result.conflictDetails.filter(function(d) {
            return d.type === 'overlapping_change';
        });
        _assert(overlapEntries.length >= 1, 'conflictDetails contains an overlapping_change entry');
        _assert(overlapEntries[0].description.indexOf(overlappingChangeGr.getValue('number')) !== -1,
                'description references the overlapping change number');
        _assertEqual(overlapEntries[0].severity, 'high', 'overlapping_change severity is high');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-02  Happy path — CI with relationships, no conflicts
// Step description: "TC-02 — no conflicts detected"
// =============================================================================
(function tc02_noConflicts() {
    var primaryCiSysId, relatedCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('PRIMARY');
        relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        // Change window in far future with no other changes or blackouts.
        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2099-06-01 02:00:00',
            endDate:    '2099-06-01 04:00:00'
        });

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'complete', 'cmdbDataQuality');
        _assertEqual(result.hasConflicts,     false,     'hasConflicts');
        _assert(Array.isArray(result.conflictDetails),   'conflictDetails is an array');
        _assertEqual(result.conflictDetails.length, 0,  'conflictDetails is empty');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-03  Blackout window conflict
// Step description: "TC-03 — blackout window overlap"
// =============================================================================
(function tc03_blackoutConflict() {
    var primaryCiSysId, relatedCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('PRIMARY');
        relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-03-15 06:00:00',
            endDate:    '2030-03-15 08:00:00'
        });

        // Blackout window on the primary CI that overlaps the change window
        _createBlackout(primaryCiSysId, '2030-03-15 05:00:00', '2030-03-15 07:00:00');

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'complete', 'cmdbDataQuality');
        _assertEqual(result.hasConflicts,     true,      'hasConflicts');
        _assert(Array.isArray(result.conflictDetails),  'conflictDetails is an array');

        var blackoutEntries = result.conflictDetails.filter(function(d) {
            return d.type === 'blackout_window';
        });
        _assert(blackoutEntries.length >= 1, 'conflictDetails contains a blackout_window entry');
        _assertEqual(blackoutEntries[0].severity, 'critical', 'blackout_window severity is critical');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-04  Global (CI-agnostic) blackout window is respected
// Step description: "TC-04 — global blackout window"
// =============================================================================
(function tc04_globalBlackout() {
    var primaryCiSysId, relatedCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('PRIMARY');
        relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-04-20 10:00:00',
            endDate:    '2030-04-20 12:00:00'
        });

        // Global blackout — no CI specified
        _createBlackout(null, '2030-04-20 09:00:00', '2030-04-20 11:00:00');

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.hasConflicts, true, 'hasConflicts — global blackout detected');
        var blackoutEntries = result.conflictDetails.filter(function(d) {
            return d.type === 'blackout_window';
        });
        _assert(blackoutEntries.length >= 1, 'global blackout_window entry present');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-05  CMDB data quality — primary CI has no relationships (missing)
// Step description: "TC-05 — CMDB relationships missing"
// =============================================================================
(function tc05_cmdbMissing() {
    var primaryCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('ISOLATED');   // no cmdb_rel_ci records created

        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-05-01 08:00:00',
            endDate:    '2030-05-01 10:00:00'
        });

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'missing', 'cmdbDataQuality');
        _assertEqual(result.hasConflicts,    false,     'hasConflicts — must be false per spec');
        _assert(Array.isArray(result.conflictDetails),  'conflictDetails is an array');
        _assertEqual(result.conflictDetails.length, 0,  'conflictDetails must be empty per spec');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-06  No CI on the change record
// Step description: "TC-06 — change has no primary CI"
// =============================================================================
(function tc06_noCi() {
    var changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        changeGr = _createChange({
            ciSysId:   null,   // no CI
            startDate: '2030-06-01 08:00:00',
            endDate:   '2030-06-01 10:00:00'
        });

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'missing', 'cmdbDataQuality');
        _assertEqual(result.hasConflicts,    false,     'hasConflicts');
        _assert(Array.isArray(result.conflictDetails),  'conflictDetails is an array');
        // conflictDetails may be empty or contain only informational entries —
        // must not contain type=overlapping_change or type=blackout_window entries
        // if no CI is present (no CI-specific blackout query issued).
        var hardConflicts = result.conflictDetails.filter(function(d) {
            return d.type === 'overlapping_change';
        });
        _assertEqual(hardConflicts.length, 0, 'no overlapping_change entries when CI is absent');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-07  Change lookup by sys_id (not number)
// Step description: "TC-07 — lookup by sys_id"
// =============================================================================
(function tc07_lookupBySysId() {
    var primaryCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('PRIMARY');
        var relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-07-01 08:00:00',
            endDate:    '2030-07-01 10:00:00'
        });

        // ---- execute — pass sys_id instead of number --------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getUniqueValue());

        // ---- assert ------------------------------------------------------
        _assertEqual(result.cmdbDataQuality, 'complete', 'cmdbDataQuality — sys_id lookup works');
        _assert(typeof result.hasConflicts === 'boolean',  'hasConflicts is boolean');
        _assert(Array.isArray(result.conflictDetails),     'conflictDetails is an array');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-08  Change not found — graceful default return
// Step description: "TC-08 — change record not found"
// =============================================================================
(function tc08_changeNotFound() {
    // No setUp needed — use a number that cannot exist.
    var util   = new x_rr_itsmai.ConflictAssessmentUtils();
    var result = util.assessChangeConflicts('CHG_ATF_DOES_NOT_EXIST_99999');

    _assertEqual(result.cmdbDataQuality, 'missing', 'cmdbDataQuality — default on not-found');
    _assertEqual(result.hasConflicts,    false,     'hasConflicts — default on not-found');
    _assert(Array.isArray(result.conflictDetails),  'conflictDetails is an array');
    _assertEqual(result.conflictDetails.length, 0,  'conflictDetails is empty on not-found');
})();


// =============================================================================
// TC-09  Non-overlapping blackout window is not reported
// Step description: "TC-09 — non-overlapping blackout excluded"
// =============================================================================
(function tc09_nonOverlappingBlackout() {
    var primaryCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId = _createCi('PRIMARY');
        var relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        // Change: 10:00–12:00
        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-09-01 10:00:00',
            endDate:    '2030-09-01 12:00:00'
        });

        // Blackout entirely BEFORE the change window (06:00–09:00) — should not match.
        _createBlackout(primaryCiSysId, '2030-09-01 06:00:00', '2030-09-01 09:00:00');

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        var blackoutEntries = result.conflictDetails.filter(function(d) {
            return d.type === 'blackout_window';
        });
        _assertEqual(blackoutEntries.length, 0, 'non-overlapping blackout must not appear in conflictDetails');
        _assertEqual(result.hasConflicts, false, 'hasConflicts — no overlap means no conflict');

    } finally {
        _tearDown();
    }
})();


// =============================================================================
// TC-10  Cancelled / closed change on related CI is not reported as a conflict
// Step description: "TC-10 — inactive change on related CI excluded"
// =============================================================================
(function tc10_inactiveChangeExcluded() {
    var primaryCiSysId, changeGr;

    try {
        // ---- setUp -------------------------------------------------------
        primaryCiSysId     = _createCi('PRIMARY');
        var relatedCiSysId = _createCi('RELATED');
        _createCiRelationship(primaryCiSysId, relatedCiSysId);

        changeGr = _createChange({
            ciSysId:    primaryCiSysId,
            startDate:  '2030-10-01 08:00:00',
            endDate:    '2030-10-01 10:00:00'
        });

        // Overlapping window on related CI but state = Closed (7) — must be excluded.
        _createChange({
            ciSysId:    relatedCiSysId,
            startDate:  '2030-10-01 09:00:00',
            endDate:    '2030-10-01 11:00:00',
            state:      '7'   // Closed
        });

        // ---- execute -----------------------------------------------------
        var util   = new x_rr_itsmai.ConflictAssessmentUtils();
        var result = util.assessChangeConflicts(changeGr.getValue('number'));

        // ---- assert ------------------------------------------------------
        var overlapEntries = result.conflictDetails.filter(function(d) {
            return d.type === 'overlapping_change';
        });
        _assertEqual(overlapEntries.length, 0,  'closed change must not appear as overlapping_change');
        _assertEqual(result.hasConflicts,  false, 'hasConflicts — closed change does not count');

    } finally {
        _tearDown();
    }
})();
