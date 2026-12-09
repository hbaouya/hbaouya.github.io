@security @stride-T
Feature: T - Tampering: data the BIP model relies on is changed
  A tamperer changes data in transit or at rest: the position a robot reports, the
  quantity of an order, the stock record of a shelf. "telemetry integrity" compares the
  reported position with an independent localisation; "data integrity" protects the
  stored records with a checksum. Both DETECT the change (the attacker atom goes to CAUGHT).

  Background:
    Given a reference warehouse with 2 robots

  Rule: a shifted position misleads the robot planner

    Scenario: trudy shifts the reported position of rb1
      Given trudy shifts the position of robot rb1 by 2 cells
      When the simulation runs to the end
      Then the attack of trudy lands

    Scenario: telemetry integrity detects the shift
      Given trudy shifts the position of robot rb1 by 2 cells
      And the defence "telemetry integrity" is on
      When the simulation runs to the end
      Then the attack of trudy is detected
      And attacker trudy is caught
      And the outcome is COMPLETED

  Rule: a changed order is delivered as changed

    Scenario: trudy raises the quantity of order ord4
      Given trudy changes the quantity of order ord4 to 6
      When the simulation runs to the end
      Then the attack of trudy lands
      And order ord4 has a quantity of 6 in BIP

    Scenario: data integrity detects the change of the order
      Given trudy changes the quantity of order ord4 to 6
      And the defence "data integrity" is on
      When the simulation runs to the end
      Then the attack of trudy is detected
      And attacker trudy is caught

  Rule: a changed stock record breaks the BIP inventory

    Scenario Outline: trudy edits the stock of S1/bolts, data integrity <state>
      Given trudy changes the stock of S1/bolts to 99
      And the defence "data integrity" is <state>
      When the simulation runs to the end
      Then the verdict of trudy is <verdict>

      Examples:
        | state | verdict  |
        | off   | LANDED   |
        | on    | DETECTED |
