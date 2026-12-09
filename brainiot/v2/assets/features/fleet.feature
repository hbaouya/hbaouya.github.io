Feature: Scaling the fleet
  The same warehouse with 2, 4, 6 and 8 robots: every order is delivered,
  without a safety violation, and the BIP inventory stays equal to the physical stock.

  Scenario Outline: <robots> robots deliver all their orders
    Given a reference warehouse with <robots> robots
    When the simulation runs to the end within <ticks> ticks
    Then the outcome is COMPLETED
    And every order is done
    And <units> units have been delivered in total
    And no safety violation is observed
    And the BIP inventory equals the physical stock

    Examples: small fleets
      | robots | ticks | units |
      | 2      | 12000 | 14    |
      | 4      | 12000 | 28    |

    @long
    Examples: large fleets
      | robots | ticks | units |
      | 6      | 12000 | 42    |
      | 8      | 15000 | 56    |
