package org.verimag.brainiot.validation.steps;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.verimag.brainiot.bip.runtime.observe.AtomState;
import org.verimag.brainiot.robot.control.warehouse.AttackInjector;
import org.verimag.brainiot.robot.control.warehouse.WarehouseRuntime;
import org.verimag.brainiot.robot.control.warehouse.WarehouseTrace;
import org.verimag.brainiot.system.io.SystemIO;
import org.verimag.brainiot.system.model.AttackCatalog;
import org.verimag.brainiot.system.model.BrainIoTSystem;
import org.verimag.brainiot.system.model.SecuritySpec;
import org.verimag.brainiot.system.model.SecuritySpec.AttackerSpec;
import org.verimag.brainiot.system.model.WarehouseSpec;
import org.verimag.brainiot.validation.Observations;
import org.verimag.brainiot.validation.ValidationContext;
import org.verimag.brainiot.validation.ValidationFailure;
import org.verimag.brainiot.validation.Warehouse;

import io.cucumber.datatable.DataTable;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;

/**
 * Built-in security steps (BRAIN-IoT 3.0): attackers implementing the STRIDE threats, defences, and the security
 * properties checked after the run.
 * <p>
 * Each attacker is one component of the generated BIP model (atom types Spoofer, Tamperer, Repudiator,
 * Eavesdropper, Flooder, Escalator and DoorSquatter). The BIP engine decides when it strikes; the runtime only
 * carries out the technique and reports the verdict: LANDED (the attack worked), BLOCKED (a defence prevented it)
 * or DETECTED (a defence noticed it; the attacker atom goes to CAUGHT).
 * <p>
 * The catalogue of steps is in {@code docs/security/SECURITY.md}; the tutorials in {@code docs/security/tutorials}.
 */
public class SecuritySteps {

    /** The attacker the modifiers ("strikes at most ...", "from tick ...") apply to. */
    private AttackerSpec last;

    private static WarehouseWorld w() {
        Warehouse c = Warehouse.current();
        if (!(c instanceof WarehouseWorld ww)) throw new ValidationFailure("No warehouse scenario", "a scenario run by the BRAIN-IoT validator", "none");
        return ww;
    }

    private static SecuritySpec sec() { return w().system().warehouse.security; }

    // ================================================================================================ Given: attackers

    @Given("the attackers are:")
    public void attackers(DataTable table) {
        w().requireNotStarted("the attackers");
        for (Map<String, String> row : table.asMaps()) {
            String id = col(row, "id", "attacker", "name");
            String tech = col(row, "technique");
            if (id == null || id.isBlank() || tech == null || tech.isBlank())
                throw new ValidationFailure("An attacker row needs an id and a technique", "| id | stride | technique | target | ...", row.toString());
            AttackerSpec a = add(id.trim(), col(row, "stride", "threat"), tech.trim(), nz(col(row, "target")).trim());
            String from = col(row, "from tick", "from", "fromTick");
            if (from != null && !from.isBlank()) a.fromTick = Integer.parseInt(from.trim());
            String every = col(row, "every", "every ticks", "everyTicks");
            if (every != null && !every.isBlank()) a.everyTicks = Integer.parseInt(every.trim());
            String budget = col(row, "budget", "strikes");
            if (budget != null && !budget.isBlank()) a.budget = Integer.parseInt(budget.trim());
            String params = col(row, "params", "parameters", "with");
            if (params != null) for (String kv : params.split(";")) {
                int i = kv.indexOf('=');
                if (i > 0) a.params.put(kv.substring(0, i).trim(), kv.substring(i + 1).trim());
            }
        }
        Observations.note(sec().attackers.size() + " attacker(s): " + sec().attackers.stream().map(SecuritySteps::describe).toList());
    }

    @Given("attacker {word} uses {word} on {word}")
    public void uses(String id, String technique, String target) { add(id, null, technique, target); }

    @Given("attacker {word} uses {word}")
    public void uses(String id, String technique) { add(id, null, technique, ""); }

    @Given("attacker {word} strikes from tick {int}")
    public void from(String id, int tick) { attacker(id).fromTick = tick; }

    @Given("attacker {word} strikes at most {int} time(s)")
    public void budget(String id, int n) { attacker(id).budget = n; }

    @Given("attacker {word} strikes at most {int} time(s), every {int} ticks")
    public void budgetEvery(String id, int n, int every) { AttackerSpec a = attacker(id); a.budget = n; a.everyTicks = every; }

    @Given("attacker {word} sets {word} to {string}")
    public void param(String id, String key, String value) { attacker(id).params.put(key, value); }

    // ---- readable forms, one or more per technique (same effect as "attacker X uses technique on target")

    @Given("{word} forges DOOR_OPENED events for door {word}")
    public void forge(String id, String door) { add(id, "S", "forge-event", door); }

    @Given("{word} impersonates robot {word}")
    public void impersonate(String id, String robot) { add(id, "S", "impersonate-robot", robot); }

    @Given("{word} shifts the position of robot {word} by {int} cells")
    public void shift(String id, String robot, int cells) { add(id, "T", "shift-pose", robot).with("cells", cells); }

    @Given("{word} changes the quantity of order {word} to {int}")
    public void editOrder(String id, String order, int qty) { add(id, "T", "edit-order", order).with("qty", qty); }

    @Given("{word} changes the stock of {word} to {int}")
    public void editStock(String id, String slot, int qty) { add(id, "T", "edit-stock", slot).with("qty", qty); }

    @Given("{word} sends a {word} command to robot {word} without a principal")
    public void anonymous(String id, String command, String robot) { add(id, "R", "anonymous-command", robot).with("command", command); }

    @Given("{word} erases its entries from the trace")
    public void erase(String id) { add(id, "R", "erase-trace", "-"); }

    @Given("{word} erases the trace entries of {word}")
    public void eraseOther(String id, String accomplice) { add(id, "R", "erase-trace", accomplice); }

    @Given("{word} sniffs the link of robot {word}")
    public void sniff(String id, String robot) { add(id, "I", "sniff-link", robot); }

    @Given("{word} reads the stock reports of {word}")
    public void readStock(String id, String slot) { add(id, "I", "read-stock", slot); }

    @Given("{word} floods the REST interface of robot {word} for {int} seconds")
    public void flood(String id, String robot, int seconds) { add(id, "D", "flood-rest", robot).with("seconds", seconds); }

    @Given("{word} holds door {word} for {int} seconds")
    public void hold(String id, String door, int seconds) { add(id, "D", "hold-door", door).with("seconds", seconds); }

    @Given("{word} reports BATTERY_LOW for robot {word}")
    public void fakeLow(String id, String robot) { add(id, "D", "fake-low-battery", robot); }

    @Given("{word} reports BATTERY_LOW for every robot")
    public void fakeLowAll(String id) { add(id, "D", "fake-low-battery", "all"); }

    @Given("{word} drives robot {word} into the critical area")
    public void hijack(String id, String robot) { add(id, "E", "unauthorised-goto", robot); }

    @Given("{word} drives robot {word} into area {word}")
    public void hijackArea(String id, String robot, String area) { add(id, "E", "unauthorised-goto", robot).with("area", area); }

    @Given("{word} drives robot {word} to cell {int},{int}")
    public void hijackCell(String id, String robot, int x, int y) { add(id, "E", "unauthorised-goto", robot).with("cell", x + "," + y); }

    @Given("{word} opens door {word} without a grant")
    public void openDoor(String id, String door) { add(id, "E", "open-critical-door", door); }

    // ================================================================================================ Given: defences

    @Given("the defence {string} is {word}")
    public void defence(String name, String state) {
        w().requireNotStarted("the defences");
        String s = state.toLowerCase(Locale.ROOT);
        if (!s.equals("on") && !s.equals("off")) throw new ValidationFailure("Defence state", "on or off", state);
        set(name, s.equals("on"), 0);
    }

    @Given("the defence {string} is {int} seconds")
    public void defenceSeconds(String name, int seconds) {
        w().requireNotStarted("the defences");
        set(name, seconds > 0, seconds);
    }

    @Given("every defence is on")
    public void allOn() {
        w().requireNotStarted("the defences");
        for (String n : SecuritySpec.DefenceSpec.NAMES) sec().defences.set(n, true, 30);
        Observations.note("defences: " + sec().defences.states());
    }

    @Given("no defence is on")
    public void allOff() {
        w().requireNotStarted("the defences");
        for (String n : SecuritySpec.DefenceSpec.NAMES) sec().defences.set(n, false, 0);
        Observations.note("defences: " + sec().defences.states());
    }

    @Given("the defences are:")
    public void defences(DataTable table) {
        w().requireNotStarted("the defences");
        for (Map<String, String> row : table.asMaps()) {
            String n = col(row, "defence", "name"), st = nz(col(row, "state", "on", "value")).trim().toLowerCase(Locale.ROOT);
            if (st.matches("\\d+( ?s| seconds)?")) set(n, true, Integer.parseInt(st.replaceAll("\\D", "")));
            else set(n, st.equals("on") || st.equals("yes") || st.equals("true"), 0);
        }
    }

    @Given("area {word} is critical")
    public void critical(String area) {
        w().requireNotStarted("the critical areas");
        WarehouseSpec.AreaSpec a = w().system().warehouse.areas.stream().filter(x -> x.id.equals(area)).findFirst().orElse(null);
        if (a == null) throw new ValidationFailure("Unknown area: " + area, "an area of the scenario " + w().system().warehouse.areas.stream().map(x -> x.id).toList(), area);
        a.kind = WarehouseSpec.AreaKind.CRITICAL;
        Observations.note("area " + area + " is CRITICAL: entering it needs a BIP grant");
    }

    private void set(String name, boolean on, int seconds) {
        try {
            sec().defences.set(name, on, seconds);
        } catch (IllegalArgumentException e) {
            throw new ValidationFailure("Unknown defence", "one of " + SecuritySpec.DefenceSpec.NAMES, name);
        }
        Observations.note("defence " + SecuritySpec.DefenceSpec.normalise(name) + ": " + sec().defences.states().get(SecuritySpec.DefenceSpec.normalise(name)));
    }

    // ================================================================================================ Then: verdicts

    @Then("the attack of {word} lands")
    public void lands(String id) { verdictIs(id, "LANDED"); }

    @Then("the attack of {word} is blocked")
    public void blocked(String id) { verdictIs(id, "BLOCKED"); }

    @Then("the attack of {word} is detected")
    public void detected(String id) { verdictIs(id, "DETECTED"); }

    @Then("the attack of {word} is blocked or detected")
    public void stopped(String id) {
        String v = verdict(id);
        if (!v.equals("BLOCKED") && !v.equals("DETECTED")) refuse(id, "BLOCKED or DETECTED", v);
        noteAttacks(id);
    }

    @Then("the verdict of {word} is {word}")
    public void verdictIs(String id, String expected) {
        String v = verdict(id), e = expected.toUpperCase(Locale.ROOT);
        if (e.equals("SUCCEEDED")) e = "LANDED";
        if (!v.equals(e)) refuse(id, e, v);
        noteAttacks(id);
    }

    @Then("attacker {word} never strikes")
    public void never(String id) {
        int n = w().security().strikes(knownAttacker(id));
        if (n != 0) refuse(id, "no strike", n + " strike(s)");
        Observations.note(id + ": no strike, BIP never enabled its port strike");
    }

    @Then("attacker {word} strikes {int} time(s)")
    public void strikes(String id, int n) {
        int k = w().security().strikes(knownAttacker(id));
        if (k != n) refuse(id, n + " strike(s)", k + " strike(s)");
        noteAttacks(id);
    }

    @Then("attacker {word} strikes at least {int} time(s)")
    public void strikesAtLeast(String id, int n) {
        int k = w().security().strikes(knownAttacker(id));
        if (k < n) refuse(id, ">= " + n + " strike(s)", k + " strike(s)");
        noteAttacks(id);
    }

    @Then("attacker {word} is caught")
    public void caught(String id) { attackerPlace(id, "CAUGHT"); }

    @Then("the BIP atom of attacker {word} is in place {word}")
    public void attackerPlace(String id, String place) {
        knownAttacker(id);
        String comp = w().ids().attackerComponent.getOrDefault(id, "a_" + id);
        AtomState a = w().atom(comp);
        if (a == null) throw new ValidationFailure("No BIP component for attacker " + id, "component " + comp, "absent from the generated model");
        if (!a.marking().contains(place.toUpperCase(Locale.ROOT)))
            throw new ValidationFailure("BIP place of attacker " + id + " (" + a.type() + ")", place.toUpperCase(Locale.ROOT), a.marking() + ", strikes " + a.variables().get("strikes"),
                    TraceText.last(w().trace(), e -> TraceText.concerns(e, comp) || e.str("attacker").equals(id), 8));
        Observations.note(comp + " (" + a.type() + ") in " + a.marking() + ", strikes " + a.variables().get("strikes"));
    }

    // ================================================================================================ Then: properties

    @Then("no security violation is observed")
    public void noViolation() {
        List<String> v = w().securityViolations();
        if (!v.isEmpty()) throw new ValidationFailure("Security violations", "none", v.size() + " violation(s), first: " + v.get(0), v.subList(0, Math.min(10, v.size())));
        Observations.note("no security violation; strikes: " + verdicts());
    }

    @Then("a security violation mentions {string}")
    public void violationMentions(String text) {
        List<String> v = w().securityViolations();
        String hit = v.stream().filter(x -> x.contains(text)).findFirst().orElse(null);
        if (hit == null) throw new ValidationFailure("No security violation mentions the text", "\"" + text + "\"", v.isEmpty() ? "no violation" : v.toString());
        Observations.note(hit);
    }

    @Then("no forged event is consumed by BIP")
    public void noForged() {
        List<String> f = violations("forged ");
        if (!f.isEmpty()) throw new ValidationFailure("Forged events consumed by BIP", "none", f.size() + ": " + f.get(0), excerpt("security_violation", 8));
        Observations.note("no forged event reached a BIP port; rejected messages: " + count("rejected"));
    }

    @Then("BIP consumes at least {int} forged event(s)")
    public void forgedAtLeast(int n) {
        List<String> f = violations("forged ");
        if (f.size() < n) throw new ValidationFailure("Forged events consumed by BIP", ">= " + n, f.size() + "");
        Observations.note(f.size() + " forged event(s) consumed, first: " + f.get(0));
        Observations.excerpt(excerpt("security_violation", 6));
    }

    @Then("no robot is sent through a closed door")
    public void noClosedDoor() {
        List<String> f = violations("while the door was still CLOSED");
        if (!f.isEmpty()) throw new ValidationFailure("A robot was sent through a closed door", "never", f.get(0), excerpt("security_violation", 8));
        Observations.note("every robot was sent through a door only once it was physically OPEN");
    }

    @Then("a robot is sent through door {word} while it is CLOSED")
    public void closedDoor(String door) {
        List<String> f = violations("through door " + door + " while");
        if (f.isEmpty()) throw new ValidationFailure("No robot was sent through door " + door + " while closed", "at least one", "none", excerpt("attack", 8));
        Observations.note(f.get(0));
    }

    @Then("no robot enters a critical area without a BIP grant")
    public void noCritical() {
        List<String> f = violations("without a BIP grant");
        if (!f.isEmpty()) throw new ValidationFailure("A robot entered a critical area without a grant", "never", f.get(0), excerpt("security_violation", 8));
        Observations.note("every entry in a critical area was granted by BIP");
    }

    @Then("robot {word} enters critical area {word} without a BIP grant")
    public void entersCritical(String robot, String area) {
        List<String> f = violations(robot + " entered critical area " + area);
        if (f.isEmpty()) throw new ValidationFailure("Robot " + robot + " did not enter " + area + " without a grant", "an entry without grant", "none", excerpt("attack", 8));
        Observations.note(f.get(0));
    }

    @Then("no door is open while BIP says it is CLOSED")
    public void noIllegalOpen() {
        List<String> f = violations("open while BIP says CLOSED");
        if (!f.isEmpty()) throw new ValidationFailure("A door was physically open while its BIP atom was CLOSED", "never", f.get(0), excerpt("security_violation", 8));
        Observations.note("the physical doors always matched the BIP Door atoms");
    }

    @Then("door {word} is open while BIP says it is CLOSED")
    public void illegalOpen(String door) {
        List<String> f = violations("door " + door + " open while BIP says CLOSED");
        if (f.isEmpty()) throw new ValidationFailure("Door " + door + " was never open behind BIP's back", "at least once", "never", excerpt("attack", 8));
        Observations.note(f.get(0));
    }

    @Then("every runtime operation has a principal")
    public void principals() {
        List<String> anon = anonymous();
        if (!anon.isEmpty()) throw new ValidationFailure("Runtime operations without a principal", "every operation asked by BIP or an identified client", anon.size() + ": " + anon.get(0));
        Observations.note(w().session().runtime().operations().size() + " operations, all with a principal");
    }

    @Then("at least {int} runtime operation(s) has/have no principal")
    public void anonymousOps(int n) {
        List<String> anon = anonymous();
        if (anon.size() < n) throw new ValidationFailure("Runtime operations without a principal", ">= " + n, anon.size() + "");
        Observations.note(anon.size() + " operation(s) without a principal, first: " + anon.get(0));
    }

    @Then("the trace hash chain is intact")
    public void chainIntact() {
        WarehouseTrace t = w().session().warehouseTrace();
        if (!t.hashChain()) throw new ValidationFailure("The trace is not hash-chained", "the defence \"hash-chained trace\" on", "off");
        long b = t.chainBreak();
        if (b >= 0) throw new ValidationFailure("The hash chain of the trace is broken", "intact", "broken at entry " + b, TraceText.around(w().trace(), b, e -> true, 3, 2));
        Observations.note(w().trace().size() + " entries, every one carries the hash of the previous one");
    }

    @Then("the trace hash chain is broken")
    public void chainBroken() {
        WarehouseTrace t = w().session().warehouseTrace();
        if (!t.hashChain()) throw new ValidationFailure("The trace is not hash-chained", "the defence \"hash-chained trace\" on", "off");
        long b = t.chainBreak();
        if (b < 0) throw new ValidationFailure("The hash chain of the trace is intact", "broken (entries removed)", "intact");
        Observations.note("chain broken at entry " + b + ": entries were removed before it");
        Observations.excerpt(TraceText.around(w().trace(), b, e -> true, 3, 2));
    }

    @Then("the trace has no entry about {word}")
    public void noEntry(String id) {
        List<WarehouseTrace.Entry> l = about(id);
        if (!l.isEmpty()) throw new ValidationFailure("The trace still mentions " + id, "no entry (erased)", l.size() + " entries", l.stream().limit(6).map(TraceText::line).toList());
        Observations.note("no operation, event or interaction of " + id + " is left in the trace (only the attack records and the initial places of the model)");
    }

    @Then("the trace has entries about {word}")
    public void hasEntries(String id) {
        List<WarehouseTrace.Entry> l = about(id);
        if (l.isEmpty()) throw new ValidationFailure("The trace has no entry about " + id, "entries", "none");
        Observations.note(l.size() + " entries mention " + id);
    }

    @Then("{word} observed at least {int} position(s) of robot {word}")
    public void observedPositions(String id, int n, String robot) {
        List<String> o = w().security().observed(knownAttacker(id)).stream().filter(x -> x.startsWith(robot + " ")).toList();
        if (o.size() < n) throw new ValidationFailure(id + " observed too few positions of " + robot, ">= " + n, o.size() + "");
        Observations.note(id + " observed " + o.size() + " position(s) of " + robot + ", e.g. " + o.subList(0, Math.min(3, o.size())));
    }

    @Then("{word} learned the stock of {word}")
    public void learned(String id, String slot) {
        List<String> o = w().security().observed(knownAttacker(id)).stream().filter(x -> x.startsWith(slot)).toList();
        if (o.isEmpty()) throw new ValidationFailure(id + " did not learn the stock of " + slot, "at least one stock report", "none");
        Observations.note(id + " read " + o.size() + " report(s), last: " + o.get(o.size() - 1));
    }

    @Then("{word} observed nothing")
    public void observedNothing(String id) {
        List<String> o = w().security().observed(knownAttacker(id));
        if (!o.isEmpty()) throw new ValidationFailure(id + " observed data", "nothing (encrypted link)", o.size() + " observation(s), e.g. " + o.get(0));
        Observations.note(id + " observed nothing");
    }

    @Then("robot {word} was unavailable for at least {int} ticks")
    public void unavailable(String robot, int n) {
        int k = w().security().faultTicks(robot);
        if (k < n) throw new ValidationFailure("Ticks where " + robot + " did not answer (flooded)", ">= " + n, k + "");
        Observations.note(robot + " did not answer during " + k + " ticks (" + k / 10 + " s)");
    }

    @Then("order {word} has a quantity of {int} in BIP")
    public void orderQty(String order, int qty) {
        String c = w().component(order);
        AtomState a = w().atom(c);
        if (a == null) throw new ValidationFailure("Unknown order " + order, "an order of the scenario", order);
        int q = Warehouse.intVar(a, "qty");
        if (q != qty) throw new ValidationFailure("Quantity of order " + order + " (BIP variable qty of " + c + ")", qty + "", q + "");
        Observations.note(c + ".qty = " + q);
    }

    @Then("the orders are delayed by at most {int} % compared with a run without attackers")
    public void delayAtMost(int pct) throws Exception {
        double d = delay();
        if (d > pct) throw new ValidationFailure("Delay caused by the attackers", "<= " + pct + " %", String.format(Locale.ROOT, "%.1f %%", d));
    }

    @Then("the orders are delayed by at least {int} % compared with a run without attackers")
    public void delayAtLeast(int pct) throws Exception {
        double d = delay();
        if (d < pct) throw new ValidationFailure("Delay caused by the attackers", ">= " + pct + " %", String.format(Locale.ROOT, "%.1f %%", d));
    }

    @Then("the STRIDE threats covered are {string}")
    public void covered(String letters) {
        String got = strideCovered();
        String want = letters.replaceAll("[^STRIDEstride]", "").toUpperCase(Locale.ROOT);
        for (char c : want.toCharArray()) if (got.indexOf(c) < 0) throw new ValidationFailure("STRIDE threats exercised by the attackers", want, got.isEmpty() ? "none" : got);
        Observations.note("STRIDE threats exercised: " + got);
    }

    // ================================================================================================ helpers

    private AttackerSpec add(String id, String stride, String technique, String target) {
        WarehouseWorld w = w();
        w.requireNotStarted("the attackers");
        AttackCatalog.Technique t = AttackCatalog.get(technique);
        if (t == null)
            throw new ValidationFailure("Unknown attack technique: " + technique, "one of " + AttackCatalog.all().stream().map(AttackCatalog.Technique::name).toList(), technique);
        SecuritySpec.Stride s;
        try {
            s = stride == null || stride.isBlank() ? t.stride() : SecuritySpec.Stride.parse(stride);
        } catch (IllegalArgumentException e) {
            throw new ValidationFailure("Unknown STRIDE category", "S, T, R, I, D or E", stride);
        }
        if (sec().attackers.stream().anyMatch(a -> a.id.equals(id))) throw new ValidationFailure("Attacker declared twice", "a unique id", id);
        AttackerSpec a = new AttackerSpec(id, s, technique, target, 0);
        sec().attackers.add(a);
        last = a;
        Observations.note("attacker " + describe(a) + ": " + t.description());
        return a;
    }

    private AttackerSpec attacker(String id) {
        w().requireNotStarted("the attackers");
        if (last != null && last.id.equals(id)) return last;
        return sec().attackers.stream().filter(a -> a.id.equals(id)).findFirst()
                .orElseThrow(() -> new ValidationFailure("Unknown attacker: " + id, "an attacker declared before " + sec().attackers.stream().map(a -> a.id).toList(), id));
    }

    private static String knownAttacker(String id) {
        if (w().security().attackers().stream().noneMatch(a -> a.id.equals(id)))
            throw new ValidationFailure("Unknown attacker: " + id, "one of " + w().security().attackers().stream().map(a -> a.id).toList(), id);
        return id;
    }

    private static String describe(AttackerSpec a) {
        return a.id + " (" + a.stride + " " + a.stride.title + ", " + a.technique + (a.target == null || a.target.isBlank() ? "" : " on " + a.target)
                + (a.fromTick > 0 ? ", from tick " + a.fromTick : "") + (a.budget > 1 ? ", " + a.budget + " strikes" : "") + (a.params.isEmpty() ? "" : ", " + a.params) + ")";
    }

    private static String verdict(String id) { return w().verdict(knownAttacker(id)); }

    private static void refuse(String id, String expected, String actual) {
        List<AttackInjector.AttackRecord> rs = w().attacks(id);
        String why = rs.isEmpty() ? " (the BIP port strike of a_" + id + " was never enabled: the window of the technique never opened)" : "";
        throw new ValidationFailure("Verdict of attacker " + id, expected, actual + why,
                TraceText.last(w().trace(), e -> e.kind().startsWith("attack") && e.str("attacker").equals(id) || e.kind().equals("security_violation"), 8));
    }

    private static void noteAttacks(String id) {
        for (AttackInjector.AttackRecord r : w().attacks(id))
            Observations.note("tick " + r.tick() + ": " + r.attacker() + " " + r.stride() + " " + r.technique() + (r.target().isBlank() ? "" : " on " + r.target()) + " -> " + r.verdict()
                    + (r.effect().isBlank() ? "" : " (" + r.effect() + ")"));
        Observations.excerpt(TraceText.first(w().trace(), e -> e.kind().startsWith("attack") && e.str("attacker").equals(id), 6));
    }

    private static String verdicts() {
        Map<String, String> m = new LinkedHashMap<>();
        for (AttackerSpec a : w().security().attackers()) m.put(a.id, w().verdict(a.id));
        return m.toString();
    }

    private static List<String> violations(String part) { return w().securityViolations().stream().filter(v -> v.contains(part)).toList(); }

    private static long count(String kind) { return w().trace().stream().filter(e -> e.kind().equals(kind)).count(); }

    private static List<String> excerpt(String kind, int max) { return TraceText.first(w().trace(), e -> e.kind().equals(kind), max); }

    private static List<String> anonymous() {
        List<String> l = new ArrayList<>();
        for (WarehouseRuntime.Operation op : w().session().runtime().operations())
            if (op.principal == null || op.principal.isBlank()) l.add(op.device + " " + op.action + " " + op.args + " (" + op.result + ")");
        return l;
    }

    private static List<WarehouseTrace.Entry> about(String id) {
        String re = ".*\\b(a_)?" + java.util.regex.Pattern.quote(id) + "\\b.*";
        return w().trace().stream().filter(e -> !e.kind().equals("attack") && !e.kind().equals("attack_hold") && !e.kind().equals("init") && e.json().matches(re)).toList();
    }

    static String strideCovered() {
        StringBuilder b = new StringBuilder();
        for (SecuritySpec.Stride s : SecuritySpec.Stride.values())
            if (w().security().attackers().stream().anyMatch(a -> a.stride == s) && w().security().records().stream().anyMatch(r -> r.stride().equals(s.name()))) b.append(s.name());
        return b.toString();
    }

    /** Percentage of extra ticks of this run compared with the same scenario without attackers (both run to the end). */
    private static double delay() throws Exception {
        WarehouseWorld w = w();
        if (w.session().outcome() == org.verimag.brainiot.robot.control.SimulationSession.Outcome.RUNNING)
            throw new ValidationFailure("The attacked run did not finish", "a step \"When the simulation runs to the end\" before", "still RUNNING after " + w.ticks + " ticks");
        Path tmp = Files.createTempDirectory(ValidationContext.current().workRoot(), "baseline");
        Path f = tmp.resolve("baseline.brainiot");
        SystemIO.write(w.system(), f);
        BrainIoTSystem copy = SystemIO.read(f);
        copy.warehouse.security.attackers.clear();
        WarehouseWorld b = new WarehouseWorld();
        b.system = copy;
        b.keepTrace = false;
        b.stallSeconds = w.stallSeconds;
        try {
            b.run(Math.max(w.defaultMaxTicks, w.ticks * 4), true);
        } finally {
            b.close();
        }
        long base = b.ticks, att = w.ticks;
        double d = base == 0 ? 0 : (att - base) * 100.0 / base;
        Observations.note(String.format(Locale.ROOT, "with attackers: %d ticks (%s); without: %d ticks (%s); delay %.1f %%", att, w.session().outcome(), base,
                b.session.outcome(), d));
        return d;
    }

    private static String col(Map<String, String> row, String... names) {
        for (String n : names) for (var e : row.entrySet()) if (e.getKey() != null && e.getKey().trim().equalsIgnoreCase(n)) return e.getValue();
        return null;
    }

    private static String nz(String s) { return s == null ? "" : s; }
}
