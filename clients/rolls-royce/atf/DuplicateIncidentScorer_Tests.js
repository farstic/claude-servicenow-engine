/**
 * =============================================================================
 * DEPLOYMENT NOTES
 * =============================================================================
 * Suite name  : DuplicateIncidentScorer — Unit Tests
 * Scope       : x_rr_itsmai
 * SUT         : x_rr_itsmai.DuplicateIncidentScorer (Script Include)
 * Test count  : 12
 * Platform    : ServiceNow (Australia release family)
 *
 * HOW TO DEPLOY
 * -------------
 * 1. In your ServiceNow instance, navigate to Automated Test Framework >
 *    Tests and create a new Test Suite named "DuplicateIncidentScorer Tests".
 * 2. For each numbered block below, create one ATF Test record inside the suite.
 *    Set the test step type to "Run server-side script".
 * 3. Paste the IIFE body (everything inside the outer function) into the
 *    "Script" field of that test step.
 * 4. Ensure the application scope is set to x_rr_itsmai before running.
 * 5. The system properties used by the SUT must exist:
 *      x_rr_itsmai.duplicate_scorer.threshold_duplicate  (default: 0.75)
 *      x_rr_itsmai.duplicate_scorer.threshold_review     (default: 0.45)
 *    Create them via sys_properties if they do not exist.
 * 6. Run the suite in a sub-production instance only. Tests insert and delete
 *    real incident records.
 *
 * DESCRIPTION SCORE NOTE (applies to all tests)
 * -----------------------------------------------
 * DuplicateIncidentScorer._descriptionSimilarity() is a placeholder that
 * always returns 0.5. Therefore the description weight contribution is always:
 *   0.5 * 0.4 = 0.2
 * All expected scores below account for this fixed contribution.
 *
 * WEIGHT REFERENCE
 *   caller      : 0.3
 *   ci          : 0.3
 *   description : 0.4  (placeholder always contributes 0.2)
 * =============================================================================
 */

// =============================================================================
// SHARED HELPERS
// Paste this block at the top of EACH test step, or extract into a Script
// Include helper if the ATF suite supports shared setup scripts.
// =============================================================================

/**
 * createTestIncident(fields, cleanupList)
 * Inserts a minimal incident record and pushes the sys_id onto cleanupList.
 * Returns the sys_id string, or throws on failure.
 */
function createTestIncident(fields, cleanupList) {
    var gr = new GlideRecord('incident');
    gr.initialize();
    gr.setValue('short_description', fields.short_description || 'ATF test incident');
    if (fields.caller_id) gr.setValue('caller_id', fields.caller_id);
    if (fields.cmdb_ci)   gr.setValue('cmdb_ci',   fields.cmdb_ci);
    gr.setValue('state', 1); // New
    var sysId = gr.insert();
    if (!sysId) throw new Error('createTestIncident: insert failed for fields: ' + JSON.stringify(fields));
    cleanupList.push(sysId);
    return sysId;
}

/**
 * deleteRecords(sysIds)
 * Deletes each incident sys_id in the array. Silently skips missing records.
 */
function deleteRecords(sysIds) {
    sysIds.forEach(function (id) {
        var gr = new GlideRecord('incident');
        if (gr.get(id)) gr.deleteRecord();
    });
}

/**
 * setProperty(name, value) / restoreProperty(name, original)
 * Thin wrappers for system-property overrides used in property-sensitive tests.
 */
function setProperty(name, value) { gs.setProperty(name, String(value)); }
function restoreProperty(name, original) {
    if (original === null) {
        var gr = new GlideRecord('sys_properties');
        gr.addQuery('name', name);
        gr.query();
        if (gr.next()) gr.deleteRecord();
    } else {
        gs.setProperty(name, original);
    }
}


// =============================================================================
// TEST 01 — All signals match
// caller match (0.3) + CI match (0.3) + desc placeholder (0.2) = 0.8 → duplicate
// =============================================================================
(function test01_AllSignalsMatch() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    // A stable caller and CI sys_id used across both incidents.
    // Using a fixed well-known test user or a real user from the instance.
    // Replace CALLER_SYS_ID and CI_SYS_ID with valid sys_ids from your instance,
    // or derive them dynamically as shown.
    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : '';

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : '';

    // --- SETUP ---
    var incomingId  = createTestIncident({ short_description: 'ATF T01 incoming',  caller_id: callerId, cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T01 candidate', caller_id: callerId, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // desc contribution always 0.2 (placeholder). Expected: 0.3+0.3+0.2 = 0.8
    t.assertTrue('T01 totalScore is 0.8', result.totalScore === 0.8);
    t.assertTrue('T01 callerMatch is 1',  result.breakdown.callerMatch === 1);
    t.assertTrue('T01 ciMatch is 1',      result.breakdown.ciMatch === 1);
    t.assertTrue('T01 descriptionScore is 0.5', result.breakdown.descriptionScore === 0.5);
    t.assertTrue('T01 recommendation is duplicate', result.recommendation === 'duplicate');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 02 — Caller and CI match, no additional description signal
// Identical to T01 because placeholder always returns 0.5.
// Score: 0.3+0.3+0.2 = 0.8 → duplicate
// Documents that description placeholder does not differentiate this case.
// =============================================================================
(function test02_CallerAndCIMatch_NoDescriptionSignal() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : '';

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : '';

    // --- SETUP ---
    // Deliberately use different short_descriptions to highlight that the
    // placeholder ignores text content entirely.
    var incomingId  = createTestIncident({ short_description: 'ATF T02 completely different text A', caller_id: callerId, cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T02 completely different text B', caller_id: callerId, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // NOTE: desc placeholder always returns 0.5 regardless of text content.
    t.assertTrue('T02 totalScore is 0.8', result.totalScore === 0.8);
    t.assertTrue('T02 recommendation is duplicate', result.recommendation === 'duplicate');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 03 — Caller match only
// caller (0.3) + ci (0) + desc (0.2) = 0.5 → review
// =============================================================================
(function test03_CallerMatchOnly() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : '';

    // Two different CIs
    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(2);
    ciGr.query();
    var ciId1 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-id-1';
    var ciId2 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-id-2';
    // Fallback: if only one CI exists, manufacture distinct fake sys_ids.
    if (ciId1 === ciId2) { ciId2 = '00000000000000000000000000000002'; }

    // --- SETUP ---
    var incomingId  = createTestIncident({ short_description: 'ATF T03 incoming',  caller_id: callerId, cmdb_ci: ciId1 }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T03 candidate', caller_id: callerId, cmdb_ci: ciId2 }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // caller=1 (0.3) + ci=0 (0) + desc=0.5 (0.2) = 0.5
    t.assertTrue('T03 totalScore is 0.5', result.totalScore === 0.5);
    t.assertTrue('T03 callerMatch is 1',  result.breakdown.callerMatch === 1);
    t.assertTrue('T03 ciMatch is 0',      result.breakdown.ciMatch === 0);
    t.assertTrue('T03 recommendation is review', result.recommendation === 'review');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 04 — CI match only
// caller (0) + ci (0.3) + desc (0.2) = 0.5 → review
// =============================================================================
(function test04_CIMatchOnly() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    // Two different callers
    var userGr = new GlideRecord('sys_user');
    userGr.setLimit(2);
    userGr.query();
    var callerId1 = userGr.next() ? userGr.getUniqueValue() : 'fake-caller-1';
    var callerId2 = userGr.next() ? userGr.getUniqueValue() : 'fake-caller-2';
    if (callerId1 === callerId2) { callerId2 = '00000000000000000000000000000003'; }

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-id';

    // --- SETUP ---
    var incomingId  = createTestIncident({ short_description: 'ATF T04 incoming',  caller_id: callerId1, cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T04 candidate', caller_id: callerId2, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // caller=0 + ci=1 (0.3) + desc=0.5 (0.2) = 0.5
    t.assertTrue('T04 totalScore is 0.5', result.totalScore === 0.5);
    t.assertTrue('T04 callerMatch is 0',  result.breakdown.callerMatch === 0);
    t.assertTrue('T04 ciMatch is 1',      result.breakdown.ciMatch === 1);
    t.assertTrue('T04 recommendation is review', result.recommendation === 'review');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 05 — No signals match
// caller (0) + ci (0) + desc (0.2) = 0.2 → no_action
// =============================================================================
(function test05_NoSignalsMatch() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var userGr = new GlideRecord('sys_user');
    userGr.setLimit(2);
    userGr.query();
    var callerId1 = userGr.next() ? userGr.getUniqueValue() : 'fake-caller-1';
    var callerId2 = userGr.next() ? userGr.getUniqueValue() : 'fake-caller-2';
    if (callerId1 === callerId2) { callerId2 = '00000000000000000000000000000003'; }

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(2);
    ciGr.query();
    var ciId1 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-1';
    var ciId2 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-2';
    if (ciId1 === ciId2) { ciId2 = '00000000000000000000000000000004'; }

    // --- SETUP ---
    var incomingId  = createTestIncident({ short_description: 'ATF T05 incoming',  caller_id: callerId1, cmdb_ci: ciId1 }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T05 candidate', caller_id: callerId2, cmdb_ci: ciId2 }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // caller=0 + ci=0 + desc=0.5 (0.2) = 0.2
    t.assertTrue('T05 totalScore is 0.2', result.totalScore === 0.2);
    t.assertTrue('T05 callerMatch is 0',  result.breakdown.callerMatch === 0);
    t.assertTrue('T05 ciMatch is 0',      result.breakdown.ciMatch === 0);
    t.assertTrue('T05 recommendation is no_action', result.recommendation === 'no_action');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 06 — Blank caller on incoming
// incoming.caller_id empty → callerMatch = 0
// ci match (0.3) + desc (0.2) = 0.5 → review
// =============================================================================
(function test06_BlankCallerOnIncoming() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci';

    // --- SETUP ---
    // incoming has NO caller_id
    var incomingId  = createTestIncident({ short_description: 'ATF T06 incoming',  cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T06 candidate', caller_id: callerId, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // _matchCaller returns 0 when incoming.caller is empty string.
    // ci=1 (0.3) + caller=0 + desc=0.5 (0.2) = 0.5
    t.assertTrue('T06 totalScore is 0.5', result.totalScore === 0.5);
    t.assertTrue('T06 callerMatch is 0',  result.breakdown.callerMatch === 0);
    t.assertTrue('T06 ciMatch is 1',      result.breakdown.ciMatch === 1);
    t.assertTrue('T06 recommendation is review', result.recommendation === 'review');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 07 — Blank CI on both incidents
// Both incidents have no cmdb_ci → ciMatch = 0
// caller match (0.3) + ci (0) + desc (0.2) = 0.5 → review
// =============================================================================
(function test07_BlankCIOnBoth() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    // --- SETUP ---
    // Neither incident has a cmdb_ci value
    var incomingId  = createTestIncident({ short_description: 'ATF T07 incoming',  caller_id: callerId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T07 candidate', caller_id: callerId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // _matchCI returns 0 when both ci values are empty string (falsy guard fires).
    // caller=1 (0.3) + ci=0 + desc=0.5 (0.2) = 0.5
    t.assertTrue('T07 totalScore is 0.5', result.totalScore === 0.5);
    t.assertTrue('T07 callerMatch is 1',  result.breakdown.callerMatch === 1);
    t.assertTrue('T07 ciMatch is 0',      result.breakdown.ciMatch === 0);
    t.assertTrue('T07 recommendation is review', result.recommendation === 'review');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 08 — Invalid incoming sys_id
// _loadIncident returns null for non-existent sys_id → score=0, no_action
// =============================================================================
(function test08_InvalidIncomingSysId() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    // --- SETUP ---
    var candidateId = createTestIncident({ short_description: 'ATF T08 candidate', caller_id: callerId }, cleanup);
    var fakeIncomingId = '00000000000000000000000000000099'; // non-existent

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(fakeIncomingId, candidateId);

    // --- ASSERT ---
    // When incoming cannot be loaded, scoreCandidate returns _buildResult(0, {0,0,0}).
    // _buildResult(0) with default thresholds (0.75 / 0.45): 0 < 0.45 → no_action.
    t.assertTrue('T08 totalScore is 0',          result.totalScore === 0);
    t.assertTrue('T08 callerMatch is 0',          result.breakdown.callerMatch === 0);
    t.assertTrue('T08 ciMatch is 0',              result.breakdown.ciMatch === 0);
    t.assertTrue('T08 descriptionScore is 0',     result.breakdown.descriptionScore === 0);
    t.assertTrue('T08 recommendation is no_action', result.recommendation === 'no_action');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 09 — Invalid candidate sys_id
// Valid incoming, non-existent candidate → score=0, no_action
// =============================================================================
(function test09_InvalidCandidateSysId() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    // --- SETUP ---
    var incomingId = createTestIncident({ short_description: 'ATF T09 incoming', caller_id: callerId }, cleanup);
    var fakeCandidateId = '00000000000000000000000000000098'; // non-existent

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, fakeCandidateId);

    // --- ASSERT ---
    t.assertTrue('T09 totalScore is 0',           result.totalScore === 0);
    t.assertTrue('T09 recommendation is no_action', result.recommendation === 'no_action');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 10 — Threshold boundary documentation
//
// NOTE: Because _descriptionSimilarity is a placeholder always returning 0.5,
// the minimum score with any two real signals is 0.2 and the maximum is 0.8.
// An exact score of 0.75 is NOT achievable with the current weight set
// (0.3+0.3+0.4*0.5=0.8 when both match; 0+0.3+0.2=0.5 or 0.3+0+0.2=0.5 otherwise).
//
// This test instead verifies the next achievable boundary: score = 0.8 >= 0.75
// (default threshold) → duplicate. It also documents the impossibility of
// achieving exactly 0.75 in a comment, so the team knows to update this test
// once _descriptionSimilarity is fully implemented.
//
// FUTURE: when _descriptionSimilarity is real, set up incidents whose text
// similarity yields a score of exactly 0.75 and assert recommendation=duplicate.
// =============================================================================
(function test10_ThresholdBoundary_DuplicateFloor() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci';

    // --- SETUP ---
    // caller+CI match → score=0.8, which is the lowest score that crosses the
    // default duplicate threshold of 0.75. Exact 0.75 is unachievable; see note above.
    var incomingId  = createTestIncident({ short_description: 'ATF T10 incoming',  caller_id: callerId, cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T10 candidate', caller_id: callerId, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    t.assertTrue('T10 totalScore is 0.8 (>= duplicate threshold 0.75)', result.totalScore === 0.8);
    t.assertTrue('T10 totalScore >= default duplicate threshold',        result.totalScore >= 0.75);
    t.assertTrue('T10 recommendation is duplicate',                      result.recommendation === 'duplicate');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 11 — Custom threshold via system property
// Override threshold_duplicate to 0.9 so that score 0.8 falls in "review" band.
// =============================================================================
(function test11_CustomThresholdProperty() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var PROP_DUPLICATE = 'x_rr_itsmai.duplicate_scorer.threshold_duplicate';
    var originalDuplicate = gs.getProperty(PROP_DUPLICATE, null);

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(1);
    ciGr.query();
    var ciId = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci';

    // --- SETUP ---
    setProperty(PROP_DUPLICATE, '0.9'); // raise bar so 0.8 no longer qualifies
    var incomingId  = createTestIncident({ short_description: 'ATF T11 incoming',  caller_id: callerId, cmdb_ci: ciId }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T11 candidate', caller_id: callerId, cmdb_ci: ciId }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // score=0.8; threshold_duplicate=0.9; threshold_review=0.45 (default)
    // 0.45 <= 0.8 < 0.9 → review
    t.assertTrue('T11 totalScore is 0.8',          result.totalScore === 0.8);
    t.assertTrue('T11 recommendation is review',   result.recommendation === 'review');

    // --- TEARDOWN ---
    restoreProperty(PROP_DUPLICATE, originalDuplicate);
    deleteRecords(cleanup);
})();


// =============================================================================
// TEST 12 — Recommendation = review boundary
// Score 0.5 falls between default thresholds (0.45 review, 0.75 duplicate) → review
// Uses: caller match only (0.3 + 0 + 0.2 = 0.5)
// =============================================================================
(function test12_ReviewBoundary() {
    var t = new sn_atf.AutomatedTestingFramework();
    var cleanup = [];

    var callerGr = new GlideRecord('sys_user');
    callerGr.addQuery('user_name', 'admin');
    callerGr.setLimit(1);
    callerGr.query();
    var callerId = callerGr.next() ? callerGr.getUniqueValue() : 'fake-caller';

    // Different CIs to keep ciMatch = 0
    var ciGr = new GlideRecord('cmdb_ci');
    ciGr.setLimit(2);
    ciGr.query();
    var ciId1 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-1';
    var ciId2 = ciGr.next() ? ciGr.getUniqueValue() : 'fake-ci-2';
    if (ciId1 === ciId2) { ciId2 = '00000000000000000000000000000005'; }

    // --- SETUP ---
    var incomingId  = createTestIncident({ short_description: 'ATF T12 incoming',  caller_id: callerId, cmdb_ci: ciId1 }, cleanup);
    var candidateId = createTestIncident({ short_description: 'ATF T12 candidate', caller_id: callerId, cmdb_ci: ciId2 }, cleanup);

    // --- EXECUTE ---
    var scorer = new x_rr_itsmai.DuplicateIncidentScorer();
    var result = scorer.scoreCandidate(incomingId, candidateId);

    // --- ASSERT ---
    // caller=1 (0.3) + ci=0 + desc=0.5 (0.2) = 0.5
    // 0.45 <= 0.5 < 0.75 → review
    t.assertTrue('T12 totalScore is 0.5',         result.totalScore === 0.5);
    t.assertTrue('T12 score >= review threshold',  result.totalScore >= 0.45);
    t.assertTrue('T12 score < duplicate threshold', result.totalScore < 0.75);
    t.assertTrue('T12 recommendation is review',   result.recommendation === 'review');

    // --- TEARDOWN ---
    deleteRecords(cleanup);
})();
