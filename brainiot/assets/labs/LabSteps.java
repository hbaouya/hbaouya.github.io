import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;

import java.util.List;

import org.verimag.brainiot.bip.runtime.observe.AtomState;
import org.verimag.brainiot.validation.Warehouse;

/**
 * Lab 2 - solution. Step definitions written by students, in features/steps/ of the project.
 * They only observe: the BIP state (atoms, places, variables), the runtime and the execution trace.
 */
public class LabSteps {

    /** Units delivered by each robot: the "delivered" variable of its BIP Robot atom. */
    @Then("every robot delivered at least {int} unit(s)")
    public void everyRobotDelivered(int min) {
        Warehouse w = Warehouse.current();
        for (String robot : w.robotIds()) {
            int d = Warehouse.intVar(w.robotAtom(robot), "delivered");
            Warehouse.check(d >= min, "Units delivered by " + robot, ">= " + min, String.valueOf(d), w.traceAbout(robot, 6));
            Warehouse.note(robot + ": " + d + " unit(s)");
        }
    }

    /** No robot does more than a given share of the total work. */
    @Then("no robot delivered more than {int} % of the units")
    public void fairShare(int percent) {
        Warehouse w = Warehouse.current();
        int total = 0;
        for (String robot : w.robotIds()) total += Warehouse.intVar(w.robotAtom(robot), "delivered");
        for (String robot : w.robotIds()) {
            int d = Warehouse.intVar(w.robotAtom(robot), "delivered");
            int share = total == 0 ? 0 : 100 * d / total;
            Warehouse.check(share <= percent, "Share of the units delivered by " + robot, "<= " + percent + " %",
                    share + " % (" + d + " of " + total + ")");
            Warehouse.note(robot + ": " + share + " % of " + total);
        }
    }

    /** Door requests: every time the robot stops in front of a door, its BIP atom enters AT_DOOR. */
    @Then("robot {word} stopped in front of a door at least {int} time(s)")
    public void stoppedAtDoors(String robot, int min) {
        Warehouse w = Warehouse.current();
        long n = w.placesEntered(robot).stream().filter(p -> p.equals("AT_DOOR")).count();
        Warehouse.check(n >= min, "Stops of " + robot + " in front of a door (place AT_DOOR)", ">= " + min, String.valueOf(n), w.traceAbout(robot, 6));
        Warehouse.note(robot + " stopped " + n + " time(s) in front of a door");
    }

    /** A When step written by students: runs the simulation for some simulated time (one tick = 100 ms). */
    @When("the simulation runs for {int} simulated seconds")
    public void runFor(int seconds) throws Exception {
        Warehouse.current().runTicks(seconds * 10);
        Warehouse.note("simulated " + seconds + " s, " + Warehouse.current().ticks() + " ticks in total");
    }

    @Then("at most {int} orders are DONE")
    public void atMostDone(int max) { ordersDone(Integer.MIN_VALUE, max); }

    @Then("at least {int} orders are DONE")
    public void atLeastDone(int min) { ordersDone(min, Integer.MAX_VALUE); }

    private static void ordersDone(int min, int max) {
        Warehouse w = Warehouse.current();
        List<AtomState> orders = w.atoms("Order");
        long done = orders.stream().filter(o -> o.marking().contains("DONE")).count();
        String expected = min == Integer.MIN_VALUE ? "<= " + max : ">= " + min;
        Warehouse.check(done >= min && done <= max, "Orders in BIP place DONE", expected, done + " of " + orders.size());
        Warehouse.note(done + " of " + orders.size() + " orders DONE");
    }
}
