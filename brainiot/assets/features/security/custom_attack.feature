@security @stride-I @lab
Feature: Lab 6 - an attack technique written by the student
  features/steps/SpyPosition.java defines the technique "spy-position" (Information
  disclosure). It is registered automatically when the scenarios run, like any step
  definition in features/steps/. features/steps/SecurityLabSteps.java adds two Then steps.

  Background:
    Given a reference warehouse with 2 robots
    And attacker spy uses spy-position on rb1
    And attacker spy strikes at most 5 times, every 100 ticks

  Scenario: the spy learns 5 positions of rb1
    When the simulation runs to the end
    Then the attack of spy lands
    And attacker spy strikes 5 times
    And spy knows where robot rb1 was at least 5 times
    And the STRIDE threats covered are "I"

  Scenario: TLS stops the spy
    Given the defence "tls" is on
    When the simulation runs to the end
    Then the attack of spy is blocked
    And spy knows nothing about robot rb1
