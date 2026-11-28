# SysML/MARTE → PRISM: an Eclipse plugin suite for probabilistic reliability analysis

This repository is a complete, buildable Eclipse plugin suite (Tycho 4.0.13, Eclipse 2025-06, Papyrus Desktop 7.1.0, Java 21) that implements, updates and extends the approach of:

> A. Baouya, D. Bennouar, O. Ait Mohamed, S. Ouchani. *Reliability analysis based on probabilistic model checking for software deployment in embedded systems.* Reliability Engineering and System Safety, 2016.

It takes a SysML activity diagram drawn in **Papyrus** and annotated with the **official OMG SysML 1.6 and MARTE 1.2 profiles** (the ones Papyrus ships, nothing else), translates it into the paper's Deployment Activity Calculus (DAC), then into a PRISM DTMC with PCTL properties. It also provides:

* a **Generate DAC & PRISM code** button on the main toolbar (Papyrus editor or `.uml` selected), also in the *SysML2PRISM* menu and in the Papyrus Model Explorer / diagram context menu;
* an Xtext editor for the **DAC terms** (Table 3), with the paper's symbols (ı ⊙ ⊗ ↣ D M J F Ex), semantic colouring, validation, and an outline with one icon per term kind;
* an Xtext editor for PRISM, with icons in the outline, labels and content assist;
* a built-in checker that proves the paper's soundness lemma on each model (strong bisimulation between the DAC semantics and the generated PRISM program) and evaluates the PCTL properties;
* deployment exploration based on Eq. 2–4;
* **real-time animation** of the activity: Play/Pause with a speed slider, shown at the same time in PlantUML and **on the Papyrus diagram itself** (tokens in red, fired flows in green, pending exception regions in orange);
* generation of the Papyrus SysML 1.6 activity diagram (`.di`/`.notation`) for models that have none, such as the examples;
* a New Project wizard with literature examples.

**Status:** `xvfb-run mvn clean verify` builds all 17 plugin bundles, the feature and the p2 update site, and runs two test bundles: the OSGi tests of the chain, and UI tests that drive a real Eclipse + Papyrus workbench (toolbar command, DAC/PRISM editors, Papyrus diagram, live animation) and save screenshots in `tests/fr.irit.satjam.sysml2prism.ui.tests/target/screenshots/`. Use `-DskipUiTests` without a display. The section [What is complete and what is not](#what-is-complete-and-what-is-not) at the end lists the limitations.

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
        └──► ...profile    (official SysML 1.6 / MARTE 1.2 stereotype access)
 ...examples (New Project wizard, 6 models)   tests/...tests (15 OSGi tests)
 features/...feature  →  releng/...site (p2 update site)
```

| Bundle | Role |
|---|---|
| `fr.irit.satjam.xtext.prism` | The supplied `Prism.xtext` grammar, unchanged. It provides the generated PRISM metamodel (`http://www.irit.fr/satjam/xtext/Prism`) and the parser. A custom validator reports duplicate declarations, unknown identifiers and labels, assignments to another module's variables, and DTMC probability sums ≠ 1. |
| `…xtext.prism.ide`, `…xtext.prism.ui` | The editor for `.prism .pm .nm .sm .props .pctl .csl`, with syntax and semantic highlighting, outline, content assist, validation markers and preferences. |
| `…xtext.dac`, `…xtext.dac.ide`, `…xtext.dac.ui` | The DAC language: `Dac.xtext` (platform, activities, parameters, partitions, one `l : T ;` term per line, PCTL properties), a validator (probabilities in [0, 1], decision sums = 1, a single ı, unique labels, unused pins, unreachable terms), semantic highlighting of operators, labels, pins, parameters, probabilities, actions/signals and platform elements, and an outline / content assist with icons. |
| `…sysml2prism.dac` | The DAC metamodel (`dac.ecore`), one class per term of Table 3: ı, ⊙, ⊗, a, a!v, a?v, D, M, J, F, Ex. It also covers the platform: processors (mips, λ), buses, components (workload), allocations, and the symbolic reliability parameters. |
| `…sysml2prism.profile` | Access to the **official** stereotypes by qualified name: `SysML::Blocks::Block`, `SysML::Allocations::Allocate`, `SysML::Activities::Probability`, `MARTE::…::HwComputing::HwProcessor`, `…::HwCommunication::HwBus`, `MARTE::MARTE_AnalysisModel::GQAM::GaStep`, `MARTE::MARTE_Foundations::Alloc::Allocate`, `…::NFPs::NfpConstraint`. Outside Eclipse it registers the Papyrus pathmaps and static profiles from the jars on the classpath. |
| `…sysml2prism.m2m` | Two QVTo transformations: `Sysml2Dac` (rules R1–R8) and `Dac2Prism` (Γ0–Γ9, the Γ function of Listing 2). A Java black-box library supplies stereotype values, PRISM identifiers and guard parsing with the Xtext parser. |
| `…sysml2prism.m2t` | Two Acceleo 3 modules, compiled in memory: `generatePrism.mtl` (PRISM model → `.prism` + `.props`, precedence-aware) and `generateDac.mtl` (DAC model → `.dac` terms in the paper's notation, re-parsed by the DAC Xtext language). |
| `…sysml2prism.semantics` | The executable semantics:<br>• the DAC SOS rules of Table 4, with a DTMC built under uniform interleaving;<br>• a PRISM DTMC interpreter over the Xtext AST;<br>• a PCTL checker for `P=?` and `P~p` with U, F, G, X and bounded `<=T`;<br>• partition-refinement bisimulation;<br>• the Eq. 2–4 deployment explorer. |
| `…sysml2prism.core` | Facade over the chain: UML → DAC → PRISM → text → Xtext re-parse. It also runs verification and deployment exploration. |
| `…sysml2prism.animation` | `AnimationSession`, which runs the activity step by step:<br>• pick a transition and an outcome yourself, take a random step, run, go back or reset;<br>• tracks the probability of the path taken;<br>• co-simulates the generated PRISM program, matching on label sets. Any divergence would be a translation bug. |
| `…sysml2prism.plantuml` | Renders the activity with its current marking as a PlantUML diagram: partitions become composite states, tokens are highlighted, and the edges fired at the last step are drawn in red. Output is SVG or PNG, and a whole run exports as an animated GIF or a standalone HTML player. It uses the `smetana` layout, so Graphviz is not needed. |
| `…sysml2prism.papyrus` | Papyrus integration: `PapyrusDiagramGenerator` creates the SysML 1.6 activity diagram with Papyrus's own services (`CreateActivityDiagramCommand` with the SysML 1.6 representation kind, `ViewService` for partitions, nodes and flows, automatic layout); `PapyrusAnimator` draws the animation state on the GEF feedback layer of the open diagram (the model and the diagram are never modified). Elements are matched by XMI id. |
| `…sysml2prism.ui` | The toolbar buttons (**Generate DAC & PRISM code**, **Animate**, **Verify**), the *SysML2PRISM* main menu and context menu (files, Papyrus Model Explorer, Papyrus diagrams): Generate, Animate, Verify, Explore deployments, Open in Papyrus, Run external PRISM. It also provides the *SysML Animation (DAC)* view, the *Animation SysML2PRISM* launch type and *Run As* shortcut, a preference page and a console. |
| `…sysml2prism.examples` | *File > New > Project… > SysML2PRISM > Exemples SysML/MARTE → PRISM*, also available under *New > Example…*. |

### Official SysML 1.6 / MARTE 1.2 profiles only

The chain recognises only the OMG profiles shipped by Papyrus (SysML 1.6 2.4.0 `pathmap://SysML16_PROFILES/SysML.profile.uml`, MARTE 1.2.3 `pathmap://Papyrus_PROFILES/MARTE.profile.uml`), by qualified name. Values that MARTE has no attribute for are written as MARTE `«NfpConstraint»` constraints (VSL), as in the MARTE annexes:

| Paper | Official stereotype / property |
|---|---|
| software block | SysML `«Block»` |
| allocation block → processor | SysML `«Allocate»` or MARTE `«Allocate»` |
| processor power (mips) | MARTE `«HwProcessor».mips` |
| failure rate λ | `«NfpConstraint»` `failureRate = 9.0E-6` on the processor |
| bus transmission probability | MARTE `«HwBus»` + `«NfpConstraint»` `prob = …` |
| block workload | sum of MARTE `«GaStep».hostDemandOps` of the actions in the block's partition |
| action reliability | MARTE `«GaStep».prob` |
| flow probability | SysML `«Probability».probability` |

The example models are built against these profiles and open directly in Papyrus.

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

Requirements: JDK 21 and Maven 3.9 or later. The target platform is Eclipse 2025-06 with Papyrus Desktop 7.1.0, SysML 1.6 and MARTE (see `releng/…target`).

```bash
xvfb-run mvn clean verify          # all tests, including the workbench + Papyrus UI tests
mvn clean verify -DskipUiTests     # without a display
```

The update site is produced at `releng/fr.irit.satjam.sysml2prism.site/target/repository/`, with a zip next to it. To install it, open *Help > Install New Software… > Add… > Local/Archive*. Dependencies (Papyrus, SysML 1.6, MARTE, Xtext, EMF, UML2, QVTo, Acceleo) are pulled from the Eclipse 2025-06 and Papyrus repositories, which the site references.

The Xtext sources are regenerated by MWE2 during the Maven build. If you import the projects into an IDE workspace, run `mvn verify` once first: it creates `src-gen/` and downloads `plantuml-mit.jar` into the plantuml bundle's `lib/`. Then use *Import > Existing Projects*, with `releng/…target/*.target` set as the target platform.

## Using it

1. Create the examples with *File > New > Project… > SysML2PRISM*. The first example opens in Papyrus with its generated SysML activity diagram. For any other model, use *SysML2PRISM > Open in Papyrus*.
2. With the Papyrus editor active (or a `.uml` selected), use the toolbar:
   * **Generate DAC & PRISM code** writes `<model>.dac` (DAC terms), `.prism`, `.props` and the `.dacxmi` model, then opens the `.dac` and `.prism` files in their Xtext editors. A dirty Papyrus model is saved first.
   * **Animate** opens the animation view. **Play** runs the activity in real time (speed slider from 0.5 to 10 steps/s); every step is shown in PlantUML and on the open Papyrus diagram. You can also double-click an outcome to fire it, step, go back, reset, toggle the Papyrus synchronisation, or export the run as GIF/HTML. The right-hand pane shows the co-simulated PRISM state and the trace, with icons.
   * **Verify** prints the bisimulation result and the value of each property to the *SysML2PRISM* console.
3. The *SysML2PRISM* main menu and context menu also offer **Explore deployments** (Eq. 2–4) and **Run PRISM (external)**.
4. You can also launch an animation with *Run As > Animation SysML2PRISM*.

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

* the PRISM and DAC Xtext languages and editors (highlighting, validation, outline and labels with icons);
* the DAC metamodel and both QVTo transformations, on the official SysML 1.6 / MARTE 1.2 profiles;
* the Acceleo generators (DAC terms, PRISM) with Xtext re-parse;
* the built-in DTMC/PCTL checker, the bisimulation check and the deployment explorer;
* the animation engine with PRISM co-simulation, PlantUML rendering, GIF/HTML export;
* the Papyrus integration: diagram generation and live animation on the diagram;
* the toolbar button, menus, view, launch type and preferences;
* the examples wizard, the feature and the update site.

The UI tests run a real Eclipse + Papyrus workbench and click through: the Generate command (DAC and PRISM editors open, no Xtext error in the generated `.dac`), the Papyrus SysML activity diagram creation, and a real-time animation run with decorations on the Papyrus diagram.

These are limitations:

* PRISM co-simulation in the animation view and the bisimulation check apply to models with **one activity**. Models with several activities still transform and verify their properties.
* The generated Papyrus diagrams use a simple layered layout (one swimlane per partition); interruptible regions are not drawn (they appear as Ex highlights during animation).
* The `.dac` text is generated from the model for reading and checking; editing it does not feed back into the UML model.
* The built-in checker handles DTMCs and PCTL `P` operators: U, F, G, X and bounded `<=`/`<`. Rewards, steady state, CTMCs and MDPs need the external PRISM tool, which can be run from the menu.
* The paper's 48%/76% deployment improvements are not reproduced (see above).
