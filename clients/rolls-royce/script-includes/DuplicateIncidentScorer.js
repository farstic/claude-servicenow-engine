/**
 * Script Include: DuplicateIncidentScorer
 * Scope:          x_rr_itsmai
 * Description:    Scores a candidate incident against an incoming incident
 *                 across three signals and returns a recommendation.
 *
 * System properties (all in scope x_rr_itsmai):
 *   x_rr_itsmai.duplicate_scorer.threshold_duplicate  (default 0.75)
 *   x_rr_itsmai.duplicate_scorer.threshold_review     (default 0.45)
 */
var DuplicateIncidentScorer = Class.create();

DuplicateIncidentScorer.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    /**
     * Scores a candidate incident against an incoming incident.
     *
     * @param  {string} incomingIncidentId  - sys_id of the newly-created / triggering incident
     * @param  {string} candidateIncidentId - sys_id of the potential duplicate
     * @returns {Object} {
     *   totalScore      {float}  0–1
     *   breakdown       {Object} { callerMatch {float}, ciMatch {float}, descriptionScore {float} }
     *   recommendation  {string} "duplicate" | "review" | "no_action"
     * }
     */
    scoreCandidate: function (incomingIncidentId, candidateIncidentId) {
        var WEIGHTS = {
            caller:      0.3,
            ci:          0.3,
            description: 0.4
        };

        var incoming  = this._loadIncident(incomingIncidentId);
        var candidate = this._loadIncident(candidateIncidentId);

        if (!incoming || !candidate) {
            gs.warn(
                'DuplicateIncidentScorer.scoreCandidate: could not load one or both incidents. ' +
                'incoming=' + incomingIncidentId + ' candidate=' + candidateIncidentId,
                'DuplicateIncidentScorer'
            );
            return this._buildResult(0, { callerMatch: 0, ciMatch: 0, descriptionScore: 0 });
        }

        var callerMatch      = this._matchCaller(incoming, candidate);
        var ciMatch          = this._matchCI(incoming, candidate);
        var descriptionScore = this._descriptionSimilarity(incoming, candidate);

        var totalScore =
            callerMatch      * WEIGHTS.caller +
            ciMatch          * WEIGHTS.ci +
            descriptionScore * WEIGHTS.description;

        // Round to four decimal places to keep logs readable.
        totalScore = Math.round(totalScore * 10000) / 10000;

        var breakdown = {
            callerMatch:      callerMatch,
            ciMatch:          ciMatch,
            descriptionScore: descriptionScore
        };

        return this._buildResult(totalScore, breakdown);
    },

    // ------------------------------------------------------------------
    // Private helpers
    // ------------------------------------------------------------------

    /**
     * Loads a minimal incident record into a plain object.
     * Using a plain object avoids keeping a GlideRecord in memory longer
     * than necessary and makes the scoring logic easier to test.
     */
    _loadIncident: function (sysId) {
        var gr = new GlideRecord('incident');
        gr.addQuery('sys_id', sysId);
        gr.setLimit(1);
        gr.query();

        if (!gr.next()) {
            return null;
        }

        return {
            sysId:            gr.getUniqueValue(),
            caller:           gr.getValue('caller_id')            || '',
            ci:               gr.getValue('cmdb_ci')              || '',
            shortDescription: gr.getValue('short_description')    || ''
        };
    },

    /**
     * Returns 1 if both incidents have the same non-empty caller, else 0.
     */
    _matchCaller: function (incoming, candidate) {
        if (!incoming.caller || !candidate.caller) {
            return 0;
        }
        return incoming.caller === candidate.caller ? 1 : 0;
    },

    /**
     * Returns 1 if both incidents reference the same non-empty CI, else 0.
     */
    _matchCI: function (incoming, candidate) {
        if (!incoming.ci || !candidate.ci) {
            return 0;
        }
        return incoming.ci === candidate.ci ? 1 : 0;
    },

    /**
     * Placeholder for semantic similarity of short_description.
     * Actual embedding comparison is handled by an external service;
     * this method will be replaced with a callout to that service in a
     * future sprint.
     *
     * Returns a static 0.5 so the scorer remains functional end-to-end
     * before the embedding integration is wired up.
     */
    _descriptionSimilarity: function (incoming, candidate) {
        // TODO: replace with embedding-based cosine similarity once
        //       the external embedding endpoint is available.
        //       Expected signature of the real implementation:
        //         return EmbeddingServiceClient.cosineSimilarity(
        //             incoming.shortDescription,
        //             candidate.shortDescription
        //         );
        gs.debug(
            'DuplicateIncidentScorer._descriptionSimilarity: returning placeholder 0.5. ' +
            'incoming sys_id=' + incoming.sysId + ' candidate sys_id=' + candidate.sysId,
            'DuplicateIncidentScorer'
        );
        return 0.5;
    },

    /**
     * Reads thresholds from system properties, applies them, and builds
     * the result object.
     *
     * Property defaults:
     *   threshold_duplicate = 0.75  → totalScore >= this  → "duplicate"
     *   threshold_review    = 0.45  → totalScore >= this  → "review"
     *                              → below review         → "no_action"
     */
    _buildResult: function (totalScore, breakdown) {
        var thresholdDuplicate = parseFloat(
            gs.getProperty('x_rr_itsmai.duplicate_scorer.threshold_duplicate', '0.75')
        );
        var thresholdReview = parseFloat(
            gs.getProperty('x_rr_itsmai.duplicate_scorer.threshold_review', '0.45')
        );

        var recommendation;
        if (totalScore >= thresholdDuplicate) {
            recommendation = 'duplicate';
        } else if (totalScore >= thresholdReview) {
            recommendation = 'review';
        } else {
            recommendation = 'no_action';
        }

        return {
            totalScore:     totalScore,
            breakdown:      breakdown,
            recommendation: recommendation
        };
    },

    type: 'DuplicateIncidentScorer'
});
