# NOTE: OD-RR-01 — scoped app prefix unconfirmed. All references to the scoped application
#       use the placeholder <x_rr_prefix> until the scoped app name is formally agreed.

Feature: WF06 — AI Control Tower Governance and Audit Trail for Conflict Assessment
  As a GSC agent (Global Service Centre operations team) and as a platform compliance officer
  I want every invocation of the conflict assessment skill to pass AI Control Tower policy
  evaluation, be fully audited, and surface a human-in-the-loop gate when LLM confidence
  is below the defined threshold
  So that AI-generated conflict reports are traceable, governed, and never silently written
  to change records when the model is uncertain

  Background:
    Given I am authenticated in ServiceNow with the role "itil"
    And I am operating within the Service Operations Workspace
    And the Now Assist skill "WF06 - Assess Change Conflicts" is active and published
    # NOTE: OD-RR-01 — scoped app prefix unconfirmed
    And AI Control Tower is active and the policy set for "WF06 - Assess Change Conflicts"
      is in an "Enforced" state
    And AI routing is configured to use Azure OpenAI (Germany region)
    And a change request "CHG00999" exists on the change_request table with state "Assess" (state=2)

  Scenario: AI Control Tower policy evaluation passes and the conflict assessment proceeds
    @rolls-royce @wave-2 @now-assist @change-management @governance
    Given the AI Control Tower policy for "WF06 - Assess Change Conflicts" is satisfied
      (e.g., the invoking user has the required role, the record is in an eligible state,
      and no policy embargo is active)
    When I submit "Check conflicts for CHG00999" in the Now Assist panel
    Then AI Control Tower evaluates the policy before any prompt is sent to Azure OpenAI
    And the policy evaluation result is recorded as "Approved" in the AI Control Tower log
    And the prompt is forwarded to Azure OpenAI (Germany region) only after policy approval
    And the conflict assessment proceeds normally as described in WF06-Story1

  Scenario: AI Control Tower policy evaluation fails and the conflict assessment is blocked
    @rolls-royce @wave-2 @now-assist @change-management @governance
    Given the AI Control Tower policy for "WF06 - Assess Change Conflicts" is NOT satisfied
      (e.g., the invoking user lacks the required role, or a policy embargo is active)
    When I submit "Check conflicts for CHG00999" in the Now Assist panel
    Then AI Control Tower blocks the request before any prompt is sent to Azure OpenAI
    And the Now Assist panel displays the message:
      "This action is not permitted under the current AI governance policy. Contact your
       platform administrator."
    And no work note is written to change request "CHG00999"
    And an audit log entry is created on the sn_ai_audit_log table (or equivalent) recording:
      | Field              | Value                                              |
      | Invoked by         | GSC agent sys_id / user name                       |
      | Timestamp          | Date and time of the blocked attempt               |
      | Skill              | WF06 - Assess Change Conflicts                     |
      | Target record      | CHG00999 (sys_id)                                  |
      | Policy result      | Blocked                                            |
      | Block reason       | Policy name / rule that blocked the invocation     |

  Scenario: An audit log entry is created for every successful conflict assessment invocation
    @rolls-royce @wave-2 @now-assist @change-management @governance
    Given the AI Control Tower policy evaluation has passed
    And the LLM has returned a conflict assessment response for "CHG00999"
    When the conflict report is written to the work notes of "CHG00999"
    Then an audit log entry is created containing:
      | Field                    | Value                                              |
      | Invoked by               | GSC agent sys_id / user name                       |
      | Timestamp                | Date and time of invocation                        |
      | Skill                    | WF06 - Assess Change Conflicts                     |
      | Target record            | CHG00999 (sys_id)                                  |
      | Policy result            | Approved                                           |
      | Prompt summary           | Truncated or hashed summary of the prompt sent     |
      | LLM response summary     | Truncated summary of the raw LLM response          |
      | Confidence score         | Numeric confidence value returned by the LLM       |
      | Human review required    | true / false                                       |
      | Work note written        | true                                               |
    And the audit log entry is immutable — no ServiceNow user (including admin) can delete it
      without a separate audit override workflow
    And the audit log entry is accessible to users with the role "sn_ai_governance.viewer"
      (or the Rolls-Royce equivalent governance role)

  Scenario: LLM confidence score is below threshold — human-in-the-loop gate is triggered
    @rolls-royce @wave-2 @now-assist @change-management @governance
    Given the AI Control Tower policy evaluation has passed
    And the LLM returns a conflict assessment for "CHG00999" with a confidence score
      below the configured minimum threshold (e.g., < 0.75)
    When the conflict assessment response is received
    Then the conflict report is NOT automatically written to the work notes of "CHG00999"
    And the Now Assist panel displays the conflict report flagged with the banner:
      "REQUIRES REVIEW — AI confidence is below the accepted threshold. Please validate
       this report before it is written to the change record."
    And the Now Assist panel presents two actions to the GSC agent:
      | Action label              | Behaviour                                                  |
      | "Approve and write note"  | Writes the flagged report to work_notes after agent review |
      | "Discard"                 | Discards the report; no work note is written               |
    And the audit log entry records "Human review required: true" and "Work note written: false"
      until the GSC agent takes one of the two actions
    And if the agent selects "Approve and write note":
      And the work note is written to "CHG00999" with a prefix indicating human validation:
        "REVIEWED AND APPROVED BY: <agent name> at <timestamp> — AI Confidence: <score>"
      And the audit log entry is updated to "Work note written: true" and records the approver
    And if the agent selects "Discard":
      And no work note is written
      And the audit log entry is updated to "Work note written: false" and records "Discarded"

# OPEN QUESTIONS
# 1. ASSUMPTION: AI Control Tower stores invocation audit records in a table named
#    sn_ai_audit_log (or sn_ai_tower_audit_log). Confirm the exact table name and whether
#    Rolls-Royce requires a custom extension table for additional fields.
# 2. What is the agreed minimum confidence score threshold for human-in-the-loop gating?
#    Proposed default: 0.75 (75%). This must be configurable in AI Control Tower without
#    a code deployment.
# 3. ASSUMPTION: The "prompt summary" stored in the audit log is a truncated plain-text
#    summary, not the raw prompt, to avoid storing sensitive CMDB/change data at full
#    fidelity in a generic log table. Confirm whether the full prompt must be stored, and
#    if so, confirm the data classification and access control requirements.
# 4. Which ServiceNow role governs read access to the audit log entries?
#    Proposed default: sn_ai_governance.viewer. Confirm whether Rolls-Royce will use this
#    out-of-box role or define a custom role under the <x_rr_prefix> scoped app.
#    NOTE: OD-RR-01 — scoped app prefix unconfirmed.
# 5. ASSUMPTION: The human-in-the-loop gate presents the "Approve and write note" and
#    "Discard" actions only to the GSC agent who invoked the assessment. Confirm whether
#    a shift lead or change manager can also action the gate (e.g., if the invoking agent
#    is unavailable).
# 6. ASSUMPTION: The audit log entry is immutable for all roles including admin. Confirm
#    whether this is a hard platform requirement or whether a break-glass / override
#    process exists.
# 7. Does the AI Control Tower policy set for this skill require periodic re-approval
#    (e.g., every 6 months)? If so, what happens to the skill during a policy lapse?
# 8. ASSUMPTION: The "LLM response summary" in the audit log is generated by the Now Assist
#    framework and is not an additional LLM call. Confirm to avoid double-billing and
#    additional latency.
