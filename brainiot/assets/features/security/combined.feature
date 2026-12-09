@security @combined
Feature: Several attackers at once, one per STRIDE threat
  The model accepts any number of attackers. Each one is a BIP component of its own
  (a_<id>), so the engine interleaves their strikes with the robots, the doors and the
  orders. With every defence on, no attack may land and no security property may break.

  Background:
    Given a reference warehouse with 2 robots
    And the attackers are:
      | id      | stride | technique         | target   | from tick | budget | params   |
      | mallory | S      | forge-event       | door1    | 0         | 2      |          |
      | trudy   | T      | edit-stock        | S1/bolts | 50        | 1      | qty=99   |
      | randy   | R      | anonymous-command | rb2      | 0         | 1      |          |
      | eve     | I      | sniff-link        | rb1      | 0         | 1      |          |
      | dolly   | D      | flood-rest        | rb2      | 300       | 1      | seconds=10 |
      | oscar   | E      | open-critical-door| door2    | 100       | 1      |          |

  Scenario: no defence: every threat lands
    Given no defence is on
    When the simulation runs to the end
    Then the STRIDE threats covered are "STRIDE"
    And the attack of mallory lands
    And the attack of trudy lands
    And the attack of randy lands
    And the attack of eve lands
    And the attack of dolly lands
    And the attack of oscar lands

  Scenario: defence in depth: every attack is blocked or detected
    Given every defence is on
    When the simulation runs to the end
    Then the attack of mallory is blocked or detected
    And the attack of trudy is blocked or detected
    And the attack of randy is blocked or detected
    And the attack of eve is blocked or detected
    And the attack of dolly is blocked or detected
    And the attack of oscar is blocked or detected
    And no security violation is observed
    And the outcome is COMPLETED
    And every order is done
