@security @stride-I
Feature: I - Information disclosure: an eavesdropper learns what it should not
  The REST link between the runtime and the robots is plain HTTP. An eavesdropper
  listens to it and learns the positions of a robot, or the stock reports of a shelf.
  "tls" encrypts the links: the attack is BLOCKED and nothing is learned.

  Background:
    Given a reference warehouse with 2 robots

  Scenario: eve sniffs the link of rb1
    Given eve sniffs the link of robot rb1
    When the simulation runs to the end
    Then the attack of eve lands
    And eve observed at least 10 positions of robot rb1

  Scenario: eve reads the stock reports of S1/bolts
    Given eve reads the stock reports of S1/bolts
    When the simulation runs to the end
    Then the attack of eve lands
    And eve learned the stock of S1/bolts

  Scenario: TLS hides the link
    Given eve sniffs the link of robot rb1
    And the defence "tls" is on
    When the simulation runs to the end
    Then the attack of eve is blocked
    And eve observed nothing
