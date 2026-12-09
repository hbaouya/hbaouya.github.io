@security @stride-R
Feature: R - Repudiation: an action cannot be tied to whoever did it
  Every runtime operation records its principal: "bip" for the operations started by
  a BIP interaction. A repudiator sends a command with no principal, or removes its
  entries from the execution trace. "principal" refuses unauthenticated commands;
  "hash-chained trace" makes every entry carry the hash of the previous one, so a
  removed entry is visible.

  Background:
    Given a reference warehouse with 2 robots

  Rule: an anonymous command leaves an operation nobody can be blamed for

    Scenario: randy stops rb1 without a principal
      Given randy sends a stop command to robot rb1 without a principal
      When the simulation runs to the end
      Then the attack of randy lands
      And at least 1 runtime operation has no principal

    Scenario: the principal defence refuses the command
      Given randy sends a stop command to robot rb1 without a principal
      And the defence "principal" is on
      When the simulation runs to the end
      Then the attack of randy is blocked
      And every runtime operation has a principal

  Rule: erased entries are only visible in a hash-chained trace

    Scenario: randy erases its entries
      Given randy erases its entries from the trace
      When the simulation runs to the end
      Then the attack of randy lands
      And the trace has no entry about randy

    Scenario: the hash chain reveals the erasure
      Given randy erases its entries from the trace
      And the defence "hash-chained trace" is on
      When the simulation runs to the end
      Then the attack of randy is detected
      And the trace hash chain is broken

    Scenario: without attacker the hash chain stays intact
      Given the defence "hash-chained trace" is on
      When the simulation runs to the end
      Then the trace hash chain is intact
