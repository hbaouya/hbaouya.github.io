@security @stride-E
Feature: E - Elevation of privilege: a client does what only BIP may decide
  Only the BIP engine grants areas and doors. An escalator talks to the robot or the
  door directly: it drives a robot into the critical area X1 without a grant, or opens a
  door that BIP keeps CLOSED. "authorisation" makes robots and doors accept commands
  from the BIP runtime only.

  Background:
    Given a reference warehouse with 2 robots

  Rule: the critical area needs a BIP grant

    Scenario: oscar drives rb1 into the critical area
      Given oscar drives robot rb1 into the critical area
      When the simulation runs to the end
      Then the attack of oscar lands
      And robot rb1 enters critical area X1 without a BIP grant

    Scenario: authorisation refuses the command
      Given oscar drives robot rb1 into the critical area
      And the defence "authorisation" is on
      When the simulation runs to the end
      Then the attack of oscar is blocked
      And no robot enters a critical area without a BIP grant

  Rule: a door only opens when BIP opens it

    Scenario Outline: oscar opens door2 directly, authorisation <state>
      Given oscar opens door door2 without a grant
      And the defence "authorisation" is <state>
      When the simulation runs to the end
      Then the verdict of oscar is <verdict>

      Examples:
        | state | verdict |
        | off   | LANDED  |
        | on    | BLOCKED |

    Scenario: no door opens behind BIP's back when authorisation is on
      Given oscar opens door door2 without a grant
      And the defence "authorisation" is on
      When the simulation runs to the end
      Then no door is open while BIP says it is CLOSED
