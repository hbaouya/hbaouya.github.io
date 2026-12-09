@project
Feature: The project scenario runs to the end on the BIP model
  The src/*.brainiot file of the editor is validated, transformed into src-gen/*.bip
  and executed by the BIP engine with simulated robots.

  Scenario: every order of the project is delivered without a safety violation
    Given the project scenario
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And every order is done
    And every robot is back home
    And no safety violation is observed
    And the BIP inventory equals the physical stock
    And every runtime operation is traceable to a BIP port
