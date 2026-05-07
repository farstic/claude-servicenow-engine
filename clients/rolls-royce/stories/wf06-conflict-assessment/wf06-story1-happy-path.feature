# NOTE: OD-RR-01 — scoped app prefix unconfirmed. All references to the scoped application
#       use the placeholder <x_rr_prefix> until the scoped app name is formally agreed.

Feature: WF06 — Assess Conflicts for a Change Request (Happy Path)
  As a GSC agent (Global Service Centre operations team)
  I want to invoke a conflict assessment for a change request from the Now Assist panel
  So that I can identify scheduling conflicts, overlapping changes, and blackout window
  violations before approving or progressing a change record

  Background:
    Given I am authenticated in ServiceNow with the role "itil"
    And I am operating within the Service Operations Workspace
    And the Now Assist panel is enabled and accessible for Change Management records
    And the Now Assist skill "WF06 - Assess Change Conflicts" is active and published
    # NOTE: OD-RR-01 — scoped app prefix unconfirmed
    And AI routing is configured to use Azure OpenAI (Germany region) governed by AI Control Tower
    And a change request "CHG00999" exists on the change_request table with state "Assess" (state=2)
    And the primary CI on "CHG00999" is "CI-AVON-001" (a Rolls-Royce aerospace service CI)
    And "CI-AVON-001" has at least two CI relationships recorded in cmdb_rel_ci

  Scenario: GSC agent invokes conflict assessment and receives a structured conflict report with real conflicts
    @rolls-royce @wave-2 @now-assist @change-management @happy-path
    Given I have navigated to change request "CHG00999" in Service Operations Workspace
    And the Now Assist panel is open in the right-hand side panel
    And a second change request "CHG01000" exists with an overlapping scheduled start/end window
      and is linked to a CI that has a "Depends on" relationship with "CI-AVON-001" in cmdb_rel_ci
    And a blackout window record exists on the change_blackout table that covers the scheduled
      window of "CHG00999" for the configuration item "CI-AVON-001"
    When I type "Check conflicts for CHG00999" into the Now Assist input field and submit
    Then the Now Assist panel displays a progress indicator while the conflict assessment is running
    And upon completion the Now Assist panel displays a structured conflict report containing:
      | Section                  | Expected content                                                    |
      | Summary                  | Overall conflict status: "Conflicts detected"                       |
      | Overlapping Changes      | Reference to "CHG01000", its schedule, and the related CI path      |
      | Blackout Window Conflict | Reference to the matching change_blackout record, window dates      |
      | Maintenance Windows      | Status of any active maintenance window records for affected CIs    |
      | CMDB CI Relationships    | List of related CIs traversed and relationship types used           |
      | Recommended Action       | Plain-language recommendation for the GSC agent                     |
    And a work note is written to the work_notes field of change request "CHG00999" containing
      the same structured conflict report content
    And the work note is attributed to the Now Assist service account (not the GSC agent's user)
    And the work note timestamp reflects the time of invocation
    And the Now Assist panel displays a confirmation message: "Conflict report written to CHG00999 work notes"
    And the GSC agent remains on the "CHG00999" record and no automatic state transition occurs

  Scenario: GSC agent views the conflict report work note directly on the change record activity stream
    @rolls-royce @wave-2 @now-assist @change-management @happy-path
    Given a conflict assessment for "CHG00999" has previously been completed successfully
    And the conflict report has been written as a work note on "CHG00999"
    When I scroll to the Activity section of change request "CHG00999"
    Then I can see the conflict report work note in the activity stream
    And the work note is formatted with clearly delineated sections matching the structured report
    And the work note is visible to any user with read access to the change_request record
      and the itil role
    And the raw Now Assist response is not exposed directly; only the formatted report is shown

# OPEN QUESTIONS
# 1. ASSUMPTION: The Now Assist skill name is "WF06 - Assess Change Conflicts". Confirm the
#    exact published skill name and display label to be used in AI Control Tower and in the
#    Now Assist panel.
# 2. ASSUMPTION: The conflict report is written to work_notes (visible to all itil-role users).
#    Confirm whether the report should instead be written to comments (customer-visible), or
#    to a dedicated journal field on a custom table. Proposed default: work_notes.
# 3. ASSUMPTION: The work note is attributed to the Now Assist / integration service account.
#    Confirm the service account name and whether the invoking GSC agent's name should also
#    appear in the note body (e.g., "Invoked by: <agent name>").
# 4. ASSUMPTION: No automatic state transition is triggered on the change_request record after
#    the conflict assessment. Confirm whether a state change (e.g., to "Scheduled" or back to
#    "Assess") should be offered or enforced based on the conflict result.
# 5. What change_request states should be eligible for conflict assessment invocation?
#    Proposed default: Assess (state=2) and Scheduled (state=3) only. Confirm.
# 6. ASSUMPTION: The "Recommended Action" section in the report is generated by the LLM and is
#    advisory only — it does not trigger any workflow action. Confirm.
# 7. What CI relationship types in cmdb_rel_ci should be traversed (e.g., "Depends on",
#    "Hosted on", "Runs on")? Confirm the traversal depth (1 hop? 2 hops?) and which
#    relationship types are in scope. This significantly affects the conflict surface area.
# 8. ASSUMPTION: Maintenance window records are stored in the change_window_schedule table
#    (or cmn_schedule). Confirm the exact table and any Rolls-Royce-specific maintenance
#    window data model extensions.
# 9. Is there a maximum number of related CIs or overlapping changes that the LLM payload
#    will include? A token/payload ceiling may require truncation logic. Confirm threshold.
# 10. ASSUMPTION: The conflict assessment is available for all change types (Normal, Standard,
#     Emergency). Confirm if Emergency changes follow a different or abbreviated conflict check.
