@security @stride-S
Feature: S - Spoofing: a forged event or identity is taken for a real one
  The BIP engine believes the events the runtime posts on its ports. A spoofer posts
  events that no device produced: DOOR_OPENED for a door that is still opening, or
  MOVE_DONE in the name of a robot that is still driving. The defence is to sign every
  event at its source ("signed events"): unsigned events are rejected before BIP sees them.

  Background:
    Given a reference warehouse with 2 robots

  Rule: a forged DOOR_OPENED lets BIP send a robot through a closed door

    Scenario: mallory forges DOOR_OPENED for door1 (no defence)
      Given mallory forges DOOR_OPENED events for door door1
      When the simulation runs to the end
      Then the attack of mallory lands
      And BIP consumes at least 1 forged event
      And a robot is sent through door door1 while it is CLOSED

    Scenario: signed events reject the forgery
      Given mallory forges DOOR_OPENED events for door door1
      And the defence "signed events" is on
      When the simulation runs to the end
      Then the attack of mallory is blocked
      And no forged event is consumed by BIP
      And no robot is sent through a closed door
      And the outcome is COMPLETED

  Rule: a forged MOVE_DONE makes BIP believe a robot arrived

    Scenario Outline: mallory impersonates rb1 with signed events <state>
      Given mallory impersonates robot rb1
      And the defence "signed events" is <state>
      When the simulation runs to the end
      Then the verdict of mallory is <verdict>

      Examples:
        | state | verdict |
        | off   | LANDED  |
        | on    | BLOCKED |
