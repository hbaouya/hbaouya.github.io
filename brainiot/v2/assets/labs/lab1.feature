# Lab 1 - Describe and check the behaviour of the warehouse with Gherkin
# Built-in steps only (see the step catalogue). Copy this file into features/ and validate it
# from the Scenarios tab of the .brainiot editor.

Feature: Lab 1 - behaviour of the BIP-driven warehouse

  Scenario: two orders for two products are delivered to two drop areas
    Given a reference warehouse with 2 robots
    And the orders are:
      | id   | product | quantity | drop   |
      | ord1 | nuts    | 2        | DROP-N |
      | ord2 | bolts   | 3        | DROP-S |
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And order ord1 is DONE
    And order ord2 is DONE
    And 2 units of nuts have been delivered
    And 3 units of bolts have been delivered
    And the BIP inventory equals the physical stock

  Scenario: a robot that starts with a low battery charges before its first order
    Given a reference warehouse with 2 robots
    And robot rb2 has a battery of 40 %
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And robot rb2 reaches place CHARGING before place ORDERED
    And robot rb2 charges at least 1 time
    And every order is done

  Scenario Outline: <robots> robots respect the rules of the warehouse
    Given a reference warehouse with <robots> robots
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And every order is done
    And orders are accepted only by a robot at its home position
    And no door is ever granted to two robots at the same time
    And no safety violation is observed
    And every runtime operation is traceable to a BIP port

    Examples:
      | robots |
      | 2      |
      | 4      |
