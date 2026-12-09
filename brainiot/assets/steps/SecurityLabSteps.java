import java.util.List;

import org.verimag.brainiot.validation.Warehouse;

import io.cucumber.java.en.Then;

/**
 * Security steps written by a student. They read what the attacker learned through
 * Warehouse.current().security(), the same object the built-in steps use.
 */
public class SecurityLabSteps {

    @Then("{word} knows where robot {word} was at least {int} times")
    public void knows(String attacker, String robot, int n) {
        Warehouse w = Warehouse.current();
        List<String> seen = w.security().observed(attacker).stream().filter(s -> s.startsWith(robot + " ")).toList();
        Warehouse.check(seen.size() >= n, attacker + " learned positions of " + robot, ">= " + n, seen.size() + " " + seen);
        Warehouse.note(attacker + " learned " + seen);
    }

    @Then("{word} knows nothing about robot {word}")
    public void knowsNothing(String attacker, String robot) {
        List<String> seen = Warehouse.current().security().observed(attacker);
        Warehouse.check(seen.isEmpty(), attacker + " learned nothing", "no observation", seen.toString());
        Warehouse.note(attacker + " learned nothing about " + robot);
    }
}
