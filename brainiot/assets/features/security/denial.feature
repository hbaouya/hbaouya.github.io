@security @stride-D
Feature: D - Denial of service: the warehouse is slowed down or stopped
  A flooder saturates the REST interface of a robot, squats a door it never crosses,
  or reports a battery that is not low so the robot leaves for a charger. The defences:
  "rate limit" (excess requests are dropped), "grant timeout" (BIP takes the door back
  after N seconds), "battery plausibility" (a battery level that drops too fast is
  rejected). The impact is measured against the same run without attackers.

  Background:
    Given a reference warehouse with 2 robots

  Rule: flooding a robot makes it unavailable

    Scenario: dolly floods rb1 for 20 seconds
      Given dolly floods the REST interface of robot rb1 for 20 seconds
      When the simulation runs to the end
      Then the attack of dolly lands
      And robot rb1 was unavailable for at least 100 ticks

    Scenario: the rate limit keeps rb1 available
      Given dolly floods the REST interface of robot rb1 for 20 seconds
      And the defence "rate limit" is on
      When the simulation runs to the end
      Then the attack of dolly is blocked
      And the outcome is COMPLETED

  Rule: a squatted door blocks the robots that need it

    Scenario: dolly holds door1 for 10 minutes
      Given dolly holds door door1 for 600 seconds
      When the simulation runs to the end
      Then the attack of dolly lands
      And the orders are delayed by at least 20 % compared with a run without attackers

    Scenario: the grant timeout takes the door back
      Given dolly holds door door1 for 600 seconds
      And the defence "grant timeout" is 30 seconds
      When the simulation runs to the end
      Then the attack of dolly is detected
      And attacker dolly is caught
      And the outcome is COMPLETED

  Rule: a fake BATTERY_LOW sends a robot to a charger

    Scenario Outline: dolly fakes BATTERY_LOW for rb1, battery plausibility <state>
      Given dolly reports BATTERY_LOW for robot rb1
      And the defence "battery plausibility" is <state>
      When the simulation runs to the end
      Then the verdict of dolly is <verdict>
      And the outcome is COMPLETED

      Examples:
        | state | verdict  |
        | off   | LANDED   |
        | on    | DETECTED |
