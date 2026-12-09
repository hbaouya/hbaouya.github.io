@security
Feature: The attackers of this project
  The attackers are part of the model: they are listed in src/<name>.brainiot (editor
  page "Warehouse", table "Attackers") and each one is generated as a BIP component
  a_<id> in src-gen/<name>.bip. This feature runs the project scenario as it is in the
  editor, then again with every defence on.

  Scenario: the project's attackers against an undefended warehouse
    Given the project scenario
    And no defence is on
    When the simulation runs to the end
    Then the STRIDE threats covered are "STRIDE"
    And the attack of mallory lands
    And the attack of trudy lands
    And the attack of randy lands
    And the attack of eve lands
    And the attack of dolly lands
    And the attack of oscar lands

  Scenario: the same attackers against every defence
    Given the project scenario
    And every defence is on
    When the simulation runs to the end
    Then the attack of mallory is blocked or detected
    And the attack of trudy is blocked or detected
    And the attack of randy is blocked or detected
    And the attack of eve is blocked or detected
    And the attack of dolly is blocked or detected
    And the attack of oscar is blocked or detected
    And no security violation is observed
    And the outcome is COMPLETED
