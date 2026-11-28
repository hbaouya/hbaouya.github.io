# SysML/MARTE → PRISM: an Eclipse plugin suite for probabilistic reliability analysis

This repository is a complete, buildable Eclipse plugin suite (Tycho, Eclipse 2024-12, Java 17) that implements, updates and extends the approach of:

> A. Baouya, D. Bennouar, O. Ait Mohamed, S. Ouchani. *Reliability analysis based on probabilistic model checking for software deployment in embedded systems.* Reliability Engineering and System Safety, 2016.

It takes a SysML activity diagram annotated with MARTE stereotypes, translates it into the paper's Deployment Activity Calculus (DAC), then into a PRISM DTMC with PCTL properties. It also provides:

* an Xtext editor for PRISM;
* a built-in checker that proves the paper's soundness lemma on each model (strong bisimulation between the DAC semantics and the generated PRISM program) and evaluates the PCTL properties;
* deployment exploration based on Eq. 2–4;
* step-by-step animation of the activity diagram, rendered with PlantUML;
* a New Project wizard with literature examples.

**Status:** `mvn clean verify` builds all 13 bundles, the feature and the p2 update site. The 15 JUnit 5 tests, which run inside OSGi through tycho-surefire, all pass. The section [What is complete and what is not](#what-is-complete-and-what-is-not) at the end lists the limitations.

## Architecture

```
            ┌─────────────── fr.irit.satjam.sysml2prism.ui ─────────────────┐
            │ context menu · animation view · launch config · preferences    │
            └───────┬───────────────────────┬───────────────────────┬────────┘
                    │                       │                       │
     fr.irit.satjam.sysml2prism.core   ...animation  ──────►  ...plantuml (PlantUML MIT, smetana)
     (chain + verification services)   (step engine, PRISM co-simulation)
        │          │           │
        ▼          ▼           ▼
 ...m2m (QVTo)   ...m2t (Acceleo)   ...semantics (DAC SOS rules, PRISM interpreter,
 Sysml2Dac.qvto  generatePrism.mtl   DTMC checker, bisimulation, deployment explorer)
 Dac2Prism.qvto        │
        │              ▼
        ├──► fr.irit.satjam.xtext.prism (+ .ide, .ui)  ◄── PRISM metamodel = target of Dac2Prism
        ├──► ...dac        (DAC metamodel, Ecore)
        └──► ...profile    (SysML/MARTE stereotype access + bundled SysML_MARTE_Lite profile)
 ...examples (New Project wizard, 6 models)   tests/...tests (15 OSGi tests)
 features/...feature  →  releng/...site (p2 update site)
```

| Bundle | Role |
|---|---|
| `fr.irit.satjam.xtext.prism` | The supplied `Prism.xtext` grammar, unchanged. It provides the generated PRISM metamodel (`http://www.irit.fr/satjam/xtext/Prism`) and the parser. A custom validator reports duplicate declarations, unknown identifiers and labels, assignments to another module's variables, and DTMC probability sums ≠ 1. |
| `…xtext.prism.ide`, `…xtext.prism.ui` | The editor for `.prism .pm .nm .sm .props .pctl .csl`, with syntax and semantic highlighting, outline, content assist, validation markers and preferences. |
| `…sysml2prism.dac` | The DAC metamodel (`dac.ecore`), one class per term of Table 3: ı, ⊙, ⊗, a, a!v, a?v, D, M, J, F, Ex. It also covers the platform: processors (mips, λ), buses, components (workload), allocations, and the symbolic reliability parameters. |
| `…sysml2prism.profile` | Stereotype access by name, for Papyrus SysML 1.6 / MARTE, plus a bundled `SysML_MARTE_Lite.profile.uml` (pathmap `SYSML2PRISM_PROFILES`). |
| `…sysml2prism.m2m` | Two QVTo transformations: `Sysml2Dac` (rules R1–R8) and `Dac2Prism` (Γ0–Γ9, the Γ function of Listing 2). A Java black-box library supplies stereotype values, PRISM identifiers and guard parsing with the Xtext parser. |
| `…sysml2prism.m2t` | The Acceleo 3 module `generatePrism.mtl`, which turns the PRISM model into `.prism` and `.props` text with precedence-aware expression printing. It is compiled in memory, so no `.emtl` file needs to be built. |
| `…sysml2prism.semantics` | The executable semantics:<br>• the DAC SOS rules of Table 4, with a DTMC built under uniform interleaving;<br>• a PRISM DTMC interpreter over the Xtext AST;<br>• a PCTL checker for `P=?` and `P~p` with U, F, G, X and bounded `<=T`;<br>• partition-refinement bisimulation;<br>• the Eq. 2–4 deployment explorer. |
| `…sysml2prism.core` | Facade over the chain: UML → DAC → PRISM → text → Xtext re-parse. It also runs verification and deployment exploration. |
| `…sysml2prism.animation` | `AnimationSession`, which runs the activity step by step:<br>• pick a transition and an outcome yourself, take a random step, run, go back or reset;<br>• tracks the probability of the path taken;<br>• co-simulates the generated PRISM program, matching on label sets. Any divergence would be a translation bug. |
| `…sysml2prism.plantuml` | Renders the activity with its current marking as a PlantUML diagram: partitions become composite states, tokens are highlighted, and the edges fired at the last step are drawn in red. Output is SVG or PNG, and a whole run exports as an animated GIF or a standalone HTML player. It uses the `smetana` layout, so Graphviz is not needed. |
| `…sysml2prism.ui` | Adds the **SysML2PRISM** context menu on `.uml` and `.di` files: Transform, Verify, Explore deployments, Animate, Run external PRISM. It also provides the *Animation SysML (DAC)* view, the *Animation SysML2PRISM* launch type and *Run As* shortcut, a preference page and a console. |
| `…sysml2prism.examples` | *File > New > Project… > SysML2PRISM > Exemples SysML/MARTE → PRISM*, also available under *New > Example…*. |

### How "proposer library for SysML" was read

I read this as Papyrus's SysML 1.6 and MARTE profiles. The chain does not depend on Papyrus at build time. Stereotypes are looked up by name, both simple and qualified, so the following are recognized whether they come from Papyrus SysML 1.6 / MARTE or from the bundled lightweight profile:

* `Block`, `Allocate`;
* `HwProcessor` (`mips`, `failureRate`);
* `HwBus`;
* `GaStep` (`prob`, `hostDemandOps`);
* `Assign`.

The example models use the bundled `SysML_MARTE_Lite` profile, so they open without Papyrus installed. With Papyrus, open a model through *New > Papyrus Model* from the existing `.uml`, or right-click its `.di` file: the commands resolve the sibling `.uml`.

## The chain, rule by rule

**Sysml2Dac (QVTo)**

| Rule | UML/SysML/MARTE | DAC |
|---|---|---|
| R1 | Model | DacModel |
| R2 | «HwProcessor», «HwBus», software «Block» | Processor(mips, λ), Bus(prob), Component(workload) |
| R3 | «Allocate» / «Assign» | Allocation |
| R4 | Activity, ActivityPartition | Activity, Partition(component) |
| R5 | Initial / ActivityFinal / FlowFinal / Decision / Merge / Join / Fork, Action, SendSignal, AcceptEvent | ı, ⊙, ⊗, D, M, J, F, a, a!v, a?v |
| R6 | Action with an outgoing edge that interrupts an InterruptibleActivityRegion | a ↣ Ex(p, N1, N2). p is «GaStep».prob, or else the symbolic parameter `P_<block>` (Eq. 3). |
| R7 | ControlFlow / ObjectFlow | Edge(guard, «GaStep».prob). Merge and join inputs become named pins `<node>_<i>`. |
| R8 | Constraint in language PCTL/PRISM | Property |

**Dac2Prism (QVTo, the Γ function of Listing 2)**

| Rule | DAC term | PRISM |
|---|---|---|
| Γ0 | model | `dtmc`, `const double P_i`, `const int T`, one module per activity, labels `"Proc_Fail"` and `"done"`, properties |
| Γ1 | ı ↣ N | `[l] l -> (l'=false)&(L(N)'=true);` |
| Γ2 | a ↣ N | Same as Γ1. A probabilistic edge gives `p:(…) + 1-p:(l'=false)` (ACT-4). |
| Γ3 | F(N1..Nk) | Activates every branch. |
| Γ4 | D(g, N1, N2) | Guarded commands `l & g` and `l & !g`, or a single probabilistic choice. |
| Γ5 | M(x, y) ↣ N | One command per pin. |
| Γ6 | J(x, y) ↣ N | `[l] l_x & l_y -> …` |
| Γ7 | Ex(p, N1, N2) | `p:(…N1) + (1-p):(…N2)` |
| Γ8 | ⊙ | Clears every variable. |
| Γ9 | ⊗ | Clears its own variable. |

The default property is the one from the paper: `"reliability": P=? [ true U<=T "Proc_Fail" ]`, with T = 200. On the ACC model, the generated code has the same structure as Listing 3.

**Soundness, checked on every run.** *Verify* builds two DTMCs: M_A from the DAC SOS rules (Table 4) and M_P from the re-parsed PRISM program. It then checks that M_A ∼ M_P (strong bisimulation, the paper's lemma). It holds on all six examples. For instance, ACC gives 23 states on each side and VMU gives 18.

## Build and install

Requirements: JDK 17 or later and Maven 3.9 or later.

```bash
mvn clean verify     # ~1 min after the first download; runs the 15 OSGi tests
```

The update site is produced at `releng/fr.irit.satjam.sysml2prism.site/target/repository/`, with a zip next to it. To install it, open *Help > Install New Software… > Add… > Local/Archive*. Dependencies (Xtext, EMF, UML2, QVTo, Acceleo) are pulled from the Eclipse 2024-12 repository, which the site references.

The Xtext sources are regenerated by MWE2 during the Maven build. If you import the projects into an IDE workspace, run `mvn verify` once first: it creates `src-gen/` and downloads `plantuml-mit.jar` into the plantuml bundle's `lib/`. Then use *Import > Existing Projects*, with `releng/…target/*.target` set as the target platform.

## Using it

1. Create the examples with *File > New > Project… > SysML2PRISM*.
2. Right-click a `.uml` file and open **SysML2PRISM**:
   * **Transform to PRISM** writes `models/prism-gen/<model>.dac`, `.prism` and `.props`, which open in the Xtext PRISM editor.
   * **Verify** prints the bisimulation result and the value of each property to the *SysML2PRISM* console. Parameters come from the declared allocation (Eq. 2–3). Any that cannot be derived get the default from the preferences.
   * **Explore deployments** evaluates every block → processor allocation (Eq. 2–4) and lists the best ones.
   * **Animate** opens the animation view:
     * double-click an enabled transition or outcome to fire it;
     * toolbar buttons take a random step, run to the end, step back, reset, or export the run as GIF or HTML;
     * the right-hand pane shows the co-simulated PRISM state.
   * **Run PRISM (external)** runs the real PRISM tool on the generated files if its path is set in the preferences.
3. You can also launch an animation with *Run As > Animation SysML2PRISM*.

## Examples (wizard)

| Model | Source | Reconstructed? |
|---|---|---|
| ACC_AdaptiveCruiseControl | Paper, Fig. 13, Listing 3, Tables 5–6 | no |
| ABS_AntiLockBrakeSystem | Paper, Fig. 14, Tables 5–6 | **yes**: the flows were read from the figure and the D1 branches set to 0.5/0.5 |
| VMU_ElectricMotorInverter | Paper, Fig. 5 (after Cherfi et al., RESS 2014) | no |
| Satellite_Watchdog | Paper, Listing 1, Fig. 6–7 | no |
| DigitalCamera | Adapted from Ouchani et al., ESWA 2014 | **yes**: the probabilities are illustrative |
| ATM_Withdrawal | Adapted from Ouchani et al.'s activity-diagram case studies | **yes**: the probabilities are illustrative |

The models are generated by `tests/…/examples/ExampleModelFactory.java`, a fluent UML2 builder. You can edit that file to add more.

## Some numbers

* **ACC with every block reliability P = 0.99.** `reliability` = 0.0394040 = 1 − 0.99⁴. This is the exact closed form for four blocks in series, and a test checks it.
* **ACC deployment exploration with the Table 5/6 data.** It evaluates 252 allocations. The best has a failure probability within T of 9.42e-5, the worst 3.96e-4, about 4.2× higher.
* **The paper's figures are not reproduced.** The paper reports 48% and 76% improvements for ACC and ABS. Its exact derivation of those percentages (normalization of sl and use of λ per time unit) is not fully specified, so I implemented Eq. 2–3 as written.

## What is complete and what is not

These parts build, have tests, and work in the plugin:

* the PRISM Xtext DSL and editor;
* the DAC metamodel;
* both QVTo transformations;
* the Acceleo generator;
* the Xtext re-parse and validation;
* the built-in DTMC/PCTL checker;
* the bisimulation check;
* the deployment explorer;
* the animation engine with PRISM co-simulation;
* the PlantUML rendering and GIF/HTML export;
* the UI commands, view, launch type and preferences;
* the examples wizard;
* the feature and update site.

The tests check bundle resolution and plugin.xml registration in OSGi. The UI itself (menus, view, wizard pages) has not been clicked through in a running Eclipse.

These are limitations:

* Animation highlights tokens in the **PlantUML view**, not on the Papyrus diagram itself. Driving Papyrus/Sirius diagram decorations would need a Papyrus dependency, which was left out on purpose.
* **No Papyrus `.di`/`.notation` files are generated** for the examples. They open in the EMF UML editor, or in Papyrus after import.
* PRISM co-simulation in the animation view and the bisimulation check apply to models with **one activity**. Models with several activities still transform and verify their properties.
* The built-in checker handles DTMCs and PCTL `P` operators: U, F, G, X and bounded `<=`/`<`. Rewards, steady state, CTMCs and MDPs need the external PRISM tool, which can be run from the menu.
* The paper's 48%/76% deployment improvements are not reproduced (see above).
