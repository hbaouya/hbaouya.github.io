import io.cucumber.java.en.Then;

import org.verimag.brainiot.bip.runtime.observe.AtomState;
import org.verimag.brainiot.validation.Warehouse;

/**
 * Step definitions written in the project. Every public class of features/steps/ is compiled when the scenarios
 * are validated and used as Cucumber glue, next to the built-in steps.
 *
 * Warehouse.current() gives the scenario being validated: the scenario model before the run, then the BIP
 * engine state, the runtime and the execution trace. Warehouse.check(...) refuses a step with what was expected
 * and what was obtained; Warehouse.note(...) records what a passed step observed. Both are shown in the
 * Scenarios page of the editor.
 */
public class CustomSteps {

    @Then("every robot ends with at least {int} % battery")
    public void minimumBattery(int min) {
        Warehouse w = Warehouse.current();
        for (String robot : w.robotIds()) {
            int battery = w.battery(robot);
            Warehouse.check(battery >= min, "Final battery of " + robot, ">= " + min + " %", battery + " %");
            Warehouse.note(robot + ": " + battery + " %");
        }
    }

    @Then("robot {word} charged at most {int} times")
    public void chargedAtMost(String robot, int max) {
        Warehouse w = Warehouse.current();
        long n = w.placesEntered(robot).stream().filter(p -> p.equals("CHARGING")).count();
        Warehouse.check(n <= max, "Charging sessions of " + robot, "<= " + max, String.valueOf(n), w.traceAbout(robot, 6));
        Warehouse.note(robot + " charged " + n + " time(s)");
    }

    @Then("robot {word} completed at least {int} mission(s)")
    public void missions(String robot, int min) {
        Warehouse w = Warehouse.current();
        AtomState a = w.robotAtom(robot);
        int missions = Warehouse.intVar(a, "missions");
        Warehouse.check(missions >= min, "Missions of " + robot, ">= " + min, String.valueOf(missions));
        Warehouse.note(robot + ": " + missions + " mission(s), " + Warehouse.intVar(a, "delivered") + " unit(s) delivered");
    }
}
