Feature: Collecting and delivering an order
  A robot accepts the order at its home position, reserves the goods and a cart,
  attaches the cart, collects at the shelf, delivers to the drop area and brings the cart back.

  Background:
    Given a reference warehouse with 2 robots

  Scenario: an order of 3 nuts is collected and delivered to DROP-N
    Given the orders are:
      | id   | product | quantity | drop   |
      | ord1 | nuts    | 3        | DROP-N |
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And order ord1 is DONE
    And 3 units of nuts have been delivered
    And the total stock of nuts is 19 units
    And robot rb1 goes through the places "IDLE, ORDERED, GOODS_RESERVED, CART_RESERVED, AT_CART, CART_ATTACHED, SHELF_RESERVED, AT_SHELF, COLLECTING, COLLECTED, LOADED, AREA_RESERVED, AT_DROP, UNLOADING, UNLOADED, AT_PARK, DETACHED, IDLE" in this order
    And the BIP inventory equals the physical stock

  Scenario: goods are physically missing, the order fails without corrupting the inventory
    Given the orders are:
      | id   | product | quantity | drop   |
      | ord1 | bolts   | 2        | DROP-N |
    And 15 units of bolts are physically missing on shelf S1
    And 5 units of bolts are physically missing on shelf S6
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And order ord1 is FAILED
    And robot rb1 reaches place GOODS_SHORT before place IDLE
    And 0 units of bolts have been delivered

  Scenario: a failed cart attach is reported to BIP, which retries
    Given the next attach of robot rb1 fails
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And robot rb1 reaches place CART_FAILED before place CART_ATTACHED
    And every order is done
