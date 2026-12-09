package org.verimag.brainiot.validation.steps;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.verimag.brainiot.bip.runtime.observe.AtomState;
import org.verimag.brainiot.robot.control.RobotController;
import org.verimag.brainiot.robot.control.SimulationSession;
import org.verimag.brainiot.robot.control.warehouse.WarehouseRuntime;
import org.verimag.brainiot.robot.control.warehouse.WarehouseTrace;
import org.verimag.brainiot.system.io.SystemIO;
import org.verimag.brainiot.system.io.WarehouseScenarios;
import org.verimag.brainiot.system.model.Cell;
import org.verimag.brainiot.system.model.RobotDevice;
import org.verimag.brainiot.system.model.WarehouseSpec;
import org.verimag.brainiot.validation.FeatureCatalog;
import org.verimag.brainiot.validation.Observations;
import org.verimag.brainiot.validation.ValidationContext;
import org.verimag.brainiot.validation.ValidationFailure;

import io.cucumber.datatable.DataTable;
import io.cucumber.java.After;
import io.cucumber.java.Before;
import io.cucumber.java.Scenario;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;

/**
 * Built-in step definitions for behaviour scenarios of BIP-driven warehouses. "Given" steps build or modify the
 * scenario before the run; "When" steps run the simulation (the BIP engine decides, the runtime executes); "Then"
 * steps read the BIP engine state, the runtime and the execution trace. Every check records the observed values,
 * and a refused check says what was expected, what was obtained and shows the relevant part of the trace.
 * <p>
 * Steps written in a project ({@code features/steps/*.java}) reach the same scenario through
 * {@link org.verimag.brainiot.validation.Warehouse#current()}. The catalogue is in {@code docs/validation/STEPS.md}.
 */
public class WarehouseSteps {

    private final WarehouseWorld w = new WarehouseWorld();

    // ================================================================================================ hooks

    @Before(order = 0)
    public void before(Scenario sc) {
        ValidationContext.Config ctx = ValidationContext.current();
        try {
            w.scenarioUri = FeatureCatalog.uri(Path.of(sc.getUri()), ctx.project());
        } catch (RuntimeException e) {
            w.scenarioUri = String.valueOf(sc.getUri());
        }
        w.scenarioLine = sc.getLine() == null ? 0 : sc.getLine();
        WarehouseWorld.install(w);
    }

    @After(order = 0)
    public void after() {
        if (w.session != null) {
            try {
                var sec = w.session.runtime().security();
                List<org.verimag.brainiot.validation.ValidationReport.Attack> l = new ArrayList<>();
                for (var a : sec.attackers()) {
                    var x = new org.verimag.brainiot.validation.ValidationReport.Attack();
                    x.attacker = a.id;
                    x.stride = a.stride.name();
                    x.technique = a.technique;
                    x.target = a.target == null ? "" : a.target;
                    x.verdict = sec.verdict(a.id);
                    x.strikes = sec.strikes(a.id);
                    l.add(x);
                }
                Observations.security(l, sec.violations());
            } catch (RuntimeException e) { /* the security summary is a convenience */ }
        }
        w.close();
        WarehouseWorld.install(null);
    }

    // ================================================================================================ Given

    @Given("the project scenario")
    public void projectScenario() throws Exception {
        Path f = ValidationContext.current().scenarioFile();
        if (f == null || !Files.isRegularFile(f))
            throw new ValidationFailure("No project scenario for this run", "the .brainiot file of the editor", String.valueOf(f));
        load(f);
    }

    @Given("the scenario file {string}")
    public void scenarioFile(String path) throws Exception {
        Path f = ValidationContext.current().project().resolve(path).normalize();
        if (!Files.isRegularFile(f)) throw new ValidationFailure("Scenario file not found", path + " in the project", "missing: " + f);
        load(f);
    }

    private void load(Path f) throws Exception {
        w.requireNotStarted("choosing the scenario");
        w.system = SystemIO.read(f);
        w.origin = FeatureCatalog.uri(f, ValidationContext.current().project());
        Observations.note(describe() + ", read from " + w.origin);
    }

    @Given("a reference warehouse with {int} robots")
    public void reference(int robots) {
        w.requireNotStarted("choosing the scenario");
        w.system = WarehouseScenarios.build(robots);
        w.origin = "WarehouseScenarios.build(" + robots + ")";
        Observations.note(describe());
    }

    @Given("a reference warehouse with {int} robots, {int} carts and {int} orders")
    public void reference(int robots, int carts, int orders) {
        w.requireNotStarted("choosing the scenario");
        w.system = WarehouseScenarios.build(robots, carts, orders);
        w.origin = "WarehouseScenarios.build(" + robots + ", " + carts + ", " + orders + ")";
        Observations.note(describe());
    }

    private String describe() {
        WarehouseSpec s = w.system().warehouse;
        return "scenario " + w.system.name + ": " + w.system.robots.size() + " robots, " + s.carts.size() + " carts, " + s.shelves.size() + " shelves, "
                + s.orders.size() + " orders, " + w.system.doors.size() + " doors, " + s.chargers.size() + " chargers";
    }

    @Given("robot {word} has a battery of {int} %")
    public void battery(String robot, int pct) {
        w.requireNotStarted("the initial battery");
        RobotDevice r = w.robot(robot);
        Observations.note(robot + ": initial battery " + (int) r.initialBattery + " % -> " + pct + " %");
        r.initialBattery = pct;
    }

    @Given("shelf {word} holds {int} units of {word}")
    public void shelfStock(String shelf, int qty, String product) {
        w.requireNotStarted("the initial stock");
        WarehouseSpec.ShelfSpec s = w.system().warehouse.shelf(shelf);
        if (s == null) throw new ValidationFailure("Unknown shelf: " + shelf, "a shelf of the scenario " + w.system.warehouse.shelves.stream().map(x -> x.id).toList(), shelf);
        WarehouseSpec.StockSpec st = s.stock.stream().filter(x -> x.product.equals(product)).findFirst().orElse(null);
        if (st == null) s.stock.add(st = new WarehouseSpec.StockSpec(product, 0));
        Observations.note(shelf + "/" + product + ": " + st.quantity + " -> " + qty);
        st.quantity = qty;
    }

    @Given("the orders are:")
    public void orders(DataTable table) {
        w.requireNotStarted("the orders");
        List<WarehouseSpec.OrderSpec> l = new ArrayList<>();
        int n = 0;
        for (Map<String, String> row : table.asMaps()) {
            WarehouseSpec.OrderSpec o = new WarehouseSpec.OrderSpec();
            o.id = col(row, "id", "order");
            if (o.id == null || o.id.isBlank()) o.id = "ord" + (++n);
            o.product = col(row, "product");
            String q = col(row, "quantity", "qty");
            if (o.product == null || q == null || col(row, "drop", "area") == null)
                throw new ValidationFailure("Order table without the required columns", "columns id, product, quantity, drop [, priority]", row.keySet().toString());
            o.quantity = Integer.parseInt(q.trim());
            o.dropArea = col(row, "drop", "area");
            String p = col(row, "priority");
            if (p != null && !p.isBlank()) o.priority = Integer.parseInt(p.trim());
            l.add(o);
        }
        w.system().warehouse.orders.clear();
        w.system.warehouse.orders.addAll(l);
        Observations.note(l.size() + " order(s): " + l.stream().map(o -> o.id + "=" + o.quantity + " " + o.product + "->" + o.dropArea).toList());
    }

    private static String col(Map<String, String> row, String... names) {
        for (String n : names) for (var e : row.entrySet()) if (e.getKey().trim().equalsIgnoreCase(n)) return e.getValue();
        return null;
    }

    @Given("order {word} asks for {int} units of {word} to area {word}")
    public void order(String id, int qty, String product, String area) {
        w.requireNotStarted("the orders");
        WarehouseSpec ws = w.system().warehouse;
        WarehouseSpec.OrderSpec o = ws.order(id);
        if (o == null) ws.orders.add(o = new WarehouseSpec.OrderSpec());
        o.id = id;
        o.quantity = qty;
        o.product = product;
        o.dropArea = area;
        Observations.note("order " + id + ": " + qty + " " + product + " -> " + area);
    }

    @Given("area {word} has a capacity of {int}")
    public void areaCapacity(String area, int cap) {
        w.requireNotStarted("the capacity of an area");
        WarehouseSpec.AreaSpec a = w.system().warehouse.area(area);
        if (a == null) throw new ValidationFailure("Unknown area: " + area, "an area of the scenario " + w.system.warehouse.areas.stream().map(x -> x.id).toList(), area);
        Observations.note(area + ": capacity " + a.capacity + " -> " + cap);
        a.capacity = cap;
    }

    @Given("{int} units of {word} are physically missing on shelf {word}")
    public void missingGoods(int n, String product, String shelf) {
        w.requireNotStarted("the physical stock");
        String key = shelf + "/" + product;
        w.afterOpen.add(s -> {
            Integer slot = null;
            for (var e : s.runtime().ids().slots.entrySet()) if (e.getValue().equals(key)) slot = e.getKey();
            if (slot == null) throw new ValidationFailure("Unknown stock slot", "a slot among " + s.runtime().ids().slots.values(), key);
            s.runtime().removeGoods(slot, n);
        });
        Observations.note(n + " unit(s) of " + key + " physically removed (the BIP bookkeeping does not know until the collect)");
    }

    @Given("the next attach of robot {word} fails")
    public void attachFails(String robot) {
        w.requireNotStarted("the fault injection");
        w.robot(robot);
        w.afterOpen.add(s -> s.runtime().failNextAttach(robot));
        Observations.note("the next ATTACH_CART of " + robot + " will fail");
    }

    @Given("the drop areas accept no robot in the BIP model")
    public void noDropCapacityInBip() {
        w.requireNotStarted("the edit of the BIP model");
        w.bipPatches.add(t -> t.replaceAll("(component Area a_DROP\\w*\\(\\d+, \\d+, \\d+, )\\d+\\)", "$10)"));
        w.patchDescriptions.add("capacity 0 for every Area a_DROP* component of the generated .bip");
        Observations.note("the generated .bip will be edited: capacity 0 for the drop areas (hand-edited model)");
    }

    @Given("the stall timeout is {int} seconds")
    public void stall(int seconds) {
        w.requireNotStarted("the stall timeout");
        w.stallSeconds = (long) seconds;
        Observations.note("STALLED after " + seconds + " s without any order, cart or stock change");
    }

    // ================================================================================================ When

    @When("the BIP model is generated")
    public void generate() throws Exception {
        w.generate();
        if (w.rejection != null) Observations.note("generation refused by the validation");
        else Observations.note(w.generation.message() + ": " + w.generation.result().components() + " components, " + w.generation.result().connectors() + " connectors");
    }

    @When("the simulation runs to the end")
    public void runToEnd() throws Exception { runToEnd(w.defaultMaxTicks); }

    @When("the simulation runs to the end within {int} ticks")
    public void runToEnd(int max) throws Exception {
        long n = w.run(max, true);
        SimulationSession s = w.session;
        Observations.note(n + " ticks of 100 ms (" + n / 10 + " s simulated), " + s.engine().stepCount() + " BIP interactions, outcome " + s.outcome());
    }

    @When("the simulation runs for {int} ticks")
    public void runFor(int n) throws Exception {
        long done = w.run(n, false);
        Observations.note(done + " ticks run, outcome " + w.session.outcome());
    }

    // ================================================================================================ Then: outcome

    @Then("the outcome is {word}")
    public void outcome(String expected) {
        SimulationSession s = w.session();
        String actual = s.outcome().name();
        if (!actual.equalsIgnoreCase(expected)) {
            String why = s.deadlockReport() == null || s.deadlockReport().isBlank() ? "" : "\n" + s.deadlockReport().trim();
            if (s.outcome() == SimulationSession.Outcome.RUNNING) why = " after " + w.ticks + " ticks (more ticks needed?)";
            throw new ValidationFailure("Outcome of the simulation differs from the expected one", expected.toUpperCase(), actual + why,
                    TraceText.last(w.trace(), e -> !e.kind().equals("robot_state"), 12));
        }
        Observations.note("outcome " + actual + " after " + w.ticks + " ticks");
    }

    @Then("the stall report mentions {string}")
    public void reportMentions(String text) {
        String r = w.session().deadlockReport() == null ? "" : w.session().deadlockReport();
        if (!r.contains(text)) throw new ValidationFailure("The stall report does not contain the expected text", "\"" + text + "\"", r.isBlank() ? "(empty report)" : r.trim());
        Observations.note(r.trim().lines().limit(3).reduce((a, b) -> a + " | " + b).orElse(""));
    }

    @Then("the scenario is rejected with a message containing {string}")
    public void rejected(String text) throws Exception {
        w.generate();
        if (w.rejection == null)
            throw new ValidationFailure("The scenario was accepted by the validation", "rejection containing \"" + text + "\"", "generated: " + w.generation.bip().getFileName());
        if (!w.rejection.getMessage().contains(text))
            throw new ValidationFailure("The rejection does not contain the expected text", "\"" + text + "\"", w.rejection.getMessage());
        Observations.note(w.rejection.getMessage().lines().filter(l -> l.contains(text)).findFirst().orElse(text).trim());
    }

    // ================================================================================================ Then: orders and stock

    @Then("every order is done")
    public void allOrdersDone() {
        List<String> notDone = new ArrayList<>();
        int done = 0;
        for (AtomState o : w.atoms("Order")) {
            if (o.marking().contains("DONE")) done++;
            else notDone.add(w.element(o.name()) + " " + o.marking());
        }
        if (!notDone.isEmpty())
            throw new ValidationFailure("Some orders are not done (BIP place DONE)", "every order in DONE", notDone.toString(),
                    TraceText.last(w.trace(), e -> e.kind().equals("interaction") && e.str("connector").matches(".*o_.*"), 10));
        Observations.note(done + " order(s) in DONE");
    }

    @Then("order {word} is {word}")
    public void orderIs(String id, String place) {
        AtomState o = orderAtom(id);
        if (!o.marking().contains(place.toUpperCase()))
            throw new ValidationFailure("BIP place of order " + id, place.toUpperCase(), o.marking() + " (robot " + o.variables().get("robot") + ")",
                    TraceText.last(w.trace(), e -> TraceText.concerns(e, o.name()), 8));
        Observations.note(id + " (" + o.name() + ") in " + o.marking() + ", robot " + o.variables().get("robot"));
    }

    private AtomState orderAtom(String id) {
        for (AtomState o : w.atoms("Order")) if (w.element(o.name()).equals(id) || o.name().equals(id)) return o;
        throw new ValidationFailure("Unknown order: " + id, "an order of the scenario " + w.system().warehouse.orders.stream().map(x -> x.id).toList(), id);
    }

    @Then("shelf {word} has {int} units of {word} left")
    public void stockLeft(String shelf, int qty, String product) {
        String key = shelf + "/" + product;
        AtomState k = null;
        for (AtomState a : w.atoms("Stock")) if (key.equals(w.element(a.name())) || key.equals(w.ids().slots.get(WarehouseWorld.i(a, "id")))) k = a;
        if (k == null) throw new ValidationFailure("Unknown stock slot", "a slot among " + w.ids().slots.values(), key);
        int bip = WarehouseWorld.i(k, "stock");
        Integer phys = w.session().runtime().physicalStockByName().get(key);
        if (bip != qty || phys == null || phys != qty)
            throw new ValidationFailure("Stock of " + key, qty + " units (BIP and physical)", "BIP " + bip + ", physical " + phys + ", collected " + WarehouseWorld.i(k, "collected"),
                    TraceText.last(w.trace(), e -> e.kind().equals("physical") && e.str("what").contains(key), 8));
        Observations.note(key + ": BIP " + bip + ", physical " + phys + ", collected " + WarehouseWorld.i(k, "collected"));
    }

    @Then("the total stock of {word} is {int} units")
    public void totalStock(String product, int qty) {
        int bip = 0, phys = 0;
        Map<String, Integer> byName = w.session().runtime().physicalStockByName();
        List<String> detail = new ArrayList<>();
        for (AtomState k : w.atoms("Stock")) {
            String key = w.ids().slots.get(WarehouseWorld.i(k, "id"));
            if (key == null || !key.endsWith("/" + product)) continue;
            bip += WarehouseWorld.i(k, "stock");
            phys += byName.getOrDefault(key, 0);
            detail.add(key + "=" + WarehouseWorld.i(k, "stock"));
        }
        if (detail.isEmpty()) throw new ValidationFailure("Unknown product: " + product, "a product among " + w.system().warehouse.products(), product);
        if (bip != qty || phys != qty)
            throw new ValidationFailure("Total stock of " + product, qty + " units", "BIP " + bip + ", physical " + phys + " " + detail,
                    TraceText.last(w.trace(), e -> e.kind().equals("physical") && e.str("what").contains("/" + product), 8));
        Observations.note(product + ": " + bip + " units " + detail);
    }

    @Then("{int} units of {word} have been delivered")
    public void deliveredProduct(int qty, String product) {
        int n = 0;
        List<String> orders = new ArrayList<>();
        for (AtomState o : w.atoms("Order")) {
            WarehouseSpec.OrderSpec spec = w.system().warehouse.order(w.element(o.name()));
            if (spec == null || !product.equals(spec.product) || !o.marking().contains("DONE")) continue;
            n += WarehouseWorld.i(o, "qty");
            orders.add(spec.id + "=" + WarehouseWorld.i(o, "qty"));
        }
        if (n != qty)
            throw new ValidationFailure("Quantity of " + product + " delivered (orders in DONE)", String.valueOf(qty), n + " " + orders,
                    TraceText.last(w.trace(), e -> e.kind().equals("physical") && e.str("what").contains("unload"), 8));
        Observations.note(product + " delivered: " + n + " " + orders);
    }

    @Then("{int} units have been delivered in total")
    public void deliveredTotal(int qty) {
        int bip = w.atoms("Robot").stream().mapToInt(r -> WarehouseWorld.i(r, "delivered")).sum();
        int rt = w.session().runtime().delivered().values().stream().mapToInt(Integer::intValue).sum();
        if (bip != qty || rt != qty)
            throw new ValidationFailure("Units delivered in total", qty + " (BIP and runtime)", "BIP " + bip + ", runtime " + rt + " " + w.session().runtime().delivered());
        Observations.note("delivered: BIP " + bip + ", runtime " + rt + " per area " + w.session().runtime().delivered());
    }

    @Then("robot {word} delivered at least {int} units")
    public void robotDelivered(String robot, int min) {
        AtomState r = w.atom(w.robotComponent(robot));
        int d = WarehouseWorld.i(r, "delivered");
        if (d < min) throw new ValidationFailure("Units delivered by " + robot, ">= " + min, d + " (missions " + WarehouseWorld.i(r, "missions") + ")");
        Observations.note(robot + ": " + d + " units, " + WarehouseWorld.i(r, "missions") + " mission(s)");
    }

    @Then("the BIP inventory equals the physical stock")
    public void inventory() {
        Map<Integer, Integer> phys = w.session().runtime().physicalStock();
        List<String> bad = new ArrayList<>();
        int collected = 0;
        for (AtomState k : w.atoms("Stock")) {
            int stock = WarehouseWorld.i(k, "stock"), res = WarehouseWorld.i(k, "reserved"), id = WarehouseWorld.i(k, "id");
            String key = w.ids().slots.get(id);
            if (res != 0) bad.add(key + " still reserved " + res);
            if (stock < 0) bad.add(key + " negative stock " + stock);
            Integer p = phys.get(id);
            if (p == null || p != stock) bad.add(key + " BIP " + stock + " != physical " + p);
            collected += WarehouseWorld.i(k, "collected");
        }
        int ordered = 0;
        for (AtomState o : w.atoms("Order")) if (o.marking().contains("DONE")) ordered += WarehouseWorld.i(o, "qty");
        int deliveredBip = w.atoms("Robot").stream().mapToInt(r -> WarehouseWorld.i(r, "delivered")).sum();
        int deliveredRt = w.session().runtime().delivered().values().stream().mapToInt(Integer::intValue).sum();
        if (ordered != deliveredBip) bad.add("quantities of DONE orders " + ordered + " != BIP deliveries " + deliveredBip);
        if (deliveredBip != deliveredRt) bad.add("BIP deliveries " + deliveredBip + " != runtime deliveries " + deliveredRt);
        if (collected != deliveredBip) bad.add("collected " + collected + " != delivered " + deliveredBip);
        if (!bad.isEmpty()) throw new ValidationFailure("Inconsistent inventory", "BIP stock = physical stock, no reservation left, collected = delivered", String.join("; ", bad));
        Observations.note(phys.size() + " consistent slots; collected " + collected + " = delivered " + deliveredBip + " = DONE orders " + ordered);
    }

    // ================================================================================================ Then: robots and ordering

    @Then("every robot is back home")
    public void allHome() {
        List<String> bad = new ArrayList<>(), ok = new ArrayList<>();
        for (RobotDevice d : w.session().system().robots) {
            AtomState a = w.atom(w.robotComponent(d.id));
            RobotController rc = w.session().robot(d.id);
            Cell c = rc == null ? null : rc.cell();
            if (a == null || !a.marking().contains("IDLE") || c == null || !c.equals(d.homeCell()))
                bad.add(d.id + " in " + (a == null ? "?" : a.marking()) + " at " + c + " (home " + d.homeCell() + ")");
            else ok.add(d.id + "@" + c);
        }
        if (!bad.isEmpty()) throw new ValidationFailure("Robots away from their home position", "every robot IDLE on its home cell", String.join("; ", bad));
        Observations.note(String.join(", ", ok));
    }

    @Then("robot {word} goes through the places {string} in this order")
    public void placesInOrder(String robot, String list) {
        String atom = w.robotComponent(robot);
        List<String> expected = new ArrayList<>();
        for (String p : list.split("[,;]")) if (!p.isBlank()) expected.add(p.trim().toUpperCase());
        List<WarehouseTrace.Entry> tr = w.trace();
        List<String> visited = new ArrayList<>();
        List<long[]> seqs = TraceText.placesEntered(tr, atom, visited);
        // the initial place counts as visited first
        List<String> seq = new ArrayList<>();
        List<Long> at = new ArrayList<>();
        seq.add(initialPlace(tr, atom));
        at.add(0L);
        for (int i = 0; i < visited.size(); i++) { seq.add(visited.get(i)); at.add(seqs.get(i)[0]); }
        int k = 0;
        long lastSeq = 0;
        for (int i = 0; i < seq.size() && k < expected.size(); i++)
            if (seq.get(i).equals(expected.get(k))) { k++; lastSeq = at.get(i); }
        if (k < expected.size())
            throw new ValidationFailure("Order of the BIP places of " + robot + ": \"" + expected.get(k) + "\" is not reached after \"" + (k == 0 ? "start" : expected.get(k - 1)) + "\"",
                    String.join(" -> ", expected), compress(seq), TraceText.around(tr, lastSeq, e -> e.kind().equals("interaction") && TraceText.concerns(e, atom), 2, 6));
        Observations.note(robot + ": " + String.join(" -> ", expected) + " respected (" + seq.size() + " places entered)");
    }

    private static String initialPlace(List<WarehouseTrace.Entry> tr, String atom) {
        for (WarehouseTrace.Entry e : tr)
            if (e.kind().equals("init") && e.data().get("places") instanceof Map<?, ?> m && m.get(atom) != null) return String.valueOf(m.get(atom));
        return "IDLE";
    }

    private static String compress(List<String> seq) {
        List<String> l = new ArrayList<>();
        for (String s : seq) if (l.isEmpty() || !l.get(l.size() - 1).equals(s)) l.add(s);
        String txt = String.join(" -> ", l.size() > 45 ? l.subList(0, 45) : l);
        return l.size() > 45 ? txt + " -> ... (" + l.size() + " places)" : txt;
    }

    @Then("robot {word} reaches place {word} before place {word}")
    public void before(String robot, String first, String second) {
        String atom = w.robotComponent(robot);
        List<WarehouseTrace.Entry> tr = w.trace();
        List<String> visited = new ArrayList<>();
        List<long[]> seqs = TraceText.placesEntered(tr, atom, visited);
        int a = visited.indexOf(first.toUpperCase()), b = visited.indexOf(second.toUpperCase());
        if (a < 0 || (b >= 0 && b < a)) {
            long s = b >= 0 ? seqs.get(b)[0] : (a >= 0 ? seqs.get(a)[0] : 0);
            throw new ValidationFailure(robot + " must reach " + first + " before " + second, first + " then " + second,
                    (a < 0 ? first + " never reached" : first + " at entry " + (a + 1)) + ", " + (b < 0 ? second + " never reached" : second + " at entry " + (b + 1)) + ": "
                            + compress(visited),
                    TraceText.around(tr, s, e -> e.kind().equals("interaction") && TraceText.concerns(e, atom), 4, 3));
        }
        Observations.note(robot + ": " + first + " (entry " + (a + 1) + ") before " + second + (b < 0 ? " (never reached)" : " (entry " + (b + 1) + ")"));
        Observations.excerpt(TraceText.around(tr, seqs.get(a)[0], e -> e.kind().equals("interaction") && TraceText.concerns(e, atom), 1, 1));
    }

    @Then("robot {word} never reaches place {word}")
    public void never(String robot, String place) {
        String atom = w.robotComponent(robot);
        List<WarehouseTrace.Entry> tr = w.trace();
        List<String> visited = new ArrayList<>();
        List<long[]> seqs = TraceText.placesEntered(tr, atom, visited);
        int a = visited.indexOf(place.toUpperCase());
        if (a >= 0)
            throw new ValidationFailure(robot + " must never reach " + place, "no entry in " + place, "entry " + (a + 1),
                    TraceText.around(tr, seqs.get(a)[0], e -> e.kind().equals("interaction") && TraceText.concerns(e, atom), 3, 2));
        Observations.note(robot + ": " + visited.size() + " transitions, never in " + place);
    }

    @Then("robot {word} charges at least {int} time(s)")
    public void charges(String robot, int min) {
        String atom = w.robotComponent(robot);
        List<WarehouseTrace.Entry> tr = w.trace();
        long n = tr.stream().filter(e -> e.kind().equals("op_start") && e.str("action").equals("CHARGE_AT") && e.str("component").equals(atom)).count();
        if (n < min)
            throw new ValidationFailure("Charging sessions of " + robot + " (CHARGE_AT operations decided by BIP)", ">= " + min, String.valueOf(n),
                    TraceText.last(tr, e -> TraceText.concerns(e, atom) && (e.str("name").contains("BATTERY") || e.str("port").contains("harg")), 8));
        Observations.note(robot + ": " + n + " charging session(s), final battery " + w.session().runtime().battery(robot) + " %");
        Observations.excerpt(TraceText.first(tr, e -> e.kind().equals("op_start") && e.str("action").equals("CHARGE_AT") && e.str("component").equals(atom), 3));
    }

    @Then("orders are accepted only by a robot at its home position")
    public void acceptedAtHome() {
        w.session();
        List<String> bad = new ArrayList<>();
        for (WarehouseWorld.Acceptance a : w.acceptances)
            if (!"IDLE".equals(a.from()) || a.cell() == null || !a.cell().equals(a.home()))
                bad.add(a.robot() + " accepted an order in " + a.from() + " at " + a.cell() + " (home " + a.home() + ", BIP step " + a.step() + ")");
        if (w.acceptances.isEmpty()) throw new ValidationFailure("No order accepted", "at least one acceptance (port receive)", "none");
        if (!bad.isEmpty())
            throw new ValidationFailure("Order accepted away from the home position", "receive from IDLE, robot on its home cell", String.join("; ", bad),
                    TraceText.first(w.trace(), e -> e.kind().equals("interaction") && e.str("connector").startsWith("assign_"), 10));
        Observations.note(w.acceptances.size() + " acceptance(s), all from IDLE at the home position");
        Observations.excerpt(TraceText.first(w.trace(), e -> e.kind().equals("interaction") && e.str("connector").startsWith("assign_"), 4));
    }

    // ================================================================================================ Then: safety

    @Then("no door is ever granted to two robots at the same time")
    public void doorExclusion() {
        w.session();
        List<String> v = w.violations.stream().filter(s -> s.contains("door")).toList();
        // BIP side: a door enters CROSSING and leaves it before the next grant
        List<String> bip = new ArrayList<>();
        Map<String, String> holder = new LinkedHashMap<>();
        for (WarehouseTrace.Entry e : w.trace()) {
            if (!e.kind().equals("interaction") || !(e.data().get("transitions") instanceof List<?> l)) continue;
            String robot = null, door = null, to = null, from = null;
            for (Object o : l)
                if (o instanceof Map<?, ?> t) {
                    if ("Door".equals(t.get("type"))) { door = String.valueOf(t.get("atom")); to = String.valueOf(t.get("to")); from = String.valueOf(t.get("from")); }
                    if ("Robot".equals(t.get("type"))) robot = String.valueOf(t.get("atom"));
                }
            if (door == null) continue;
            if ("CROSSING".equals(to) && !"CROSSING".equals(from)) {
                if (holder.containsKey(door)) bip.add(TraceText.line(e) + " while " + holder.get(door) + " holds it");
                holder.put(door, robot);
            } else if (!"CROSSING".equals(to)) holder.remove(door);
        }
        if (!v.isEmpty() || !bip.isEmpty())
            throw new ValidationFailure("Mutual exclusion on doors violated", "at most one robot per door", v.size() + " runtime violation(s), " + bip.size() + " in the BIP trace",
                    new ArrayList<>(v.isEmpty() ? bip : v.subList(0, Math.min(8, v.size()))));
        Observations.note("doors crossed: " + (w.doorCrossings.isEmpty() ? "none" : w.doorCrossings) + "; never two holders (checked on every tick and in the BIP trace)");
    }

    @Then("at least {int} door crossings happened")
    public void crossings(int min) {
        w.session();
        int n = w.doorCrossings.values().stream().mapToInt(Integer::intValue).sum();
        if (n < min) throw new ValidationFailure("Door crossings (Door -> CROSSING)", ">= " + min, n + " " + w.doorCrossings);
        Observations.note(n + " crossing(s) " + w.doorCrossings);
        Observations.excerpt(TraceText.first(w.trace(), e -> e.kind().equals("interaction") && e.str("connector").contains("door"), 6));
    }

    @Then("no safety violation is observed")
    public void safety() {
        w.session();
        if (!w.violations.isEmpty())
            throw new ValidationFailure("Safety violations", "none (distance >= 0.5 m, one robot per door, area capacity, one robot per charger)",
                    w.violations.size() + " violation(s), first: " + w.violations.get(0), w.violations.subList(0, Math.min(10, w.violations.size())));
        Observations.note("checked on " + w.ticks + " ticks: minimum distance " + String.format(java.util.Locale.ROOT, "%.2f", w.minDistance) + " m, doors, areas, chargers");
    }

    @Then("every runtime operation is traceable to a BIP port")
    public void traceability() {
        List<String> bad = new ArrayList<>();
        List<WarehouseRuntime.Operation> ops = w.session().runtime().operations();
        for (WarehouseRuntime.Operation op : ops)
            if (op.cause == null || op.cause.component() == null || op.cause.component().isEmpty() || op.cause.port() == null || op.cause.port().isEmpty() || op.cause.step() <= 0)
                bad.add(op + " without a complete BIP cause");
        List<WarehouseTrace.Entry> tr = w.trace();
        long posted = tr.stream().filter(e -> e.kind().equals("event")).count();
        long consumed = tr.stream().filter(e -> e.kind().equals("consumed")).count();
        if (posted != consumed) bad.add(posted + " runtime events posted, " + consumed + " consumed by BIP");
        if (!bad.isEmpty()) throw new ValidationFailure("Incomplete traceability", "every operation caused by a BIP port, every event consumed", String.join("; ", bad));
        Observations.note(ops.size() + " operations, " + posted + " events, all tied to a component, a port and a BIP step");
    }
}
