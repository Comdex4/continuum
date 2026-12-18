import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const FLUIDS = [
  { name: "air", nu: 1.5e-5 },
  { name: "water", nu: 1.0e-6 },
] as const;

export const templates: ProblemTemplate[] = [
  {
    id: "lesdns-smagorinsky",
    conceptId: "les-and-dns",
    kind: "standard",
    difficulty: 2,
    context: "Smagorinsky eddy viscosity in an LES cell",
    generate(rng) {
      const Cs = rng.pick([0.1, 0.17, 0.2]);
      const Dmm = rng.pick([0.5, 1, 2, 5]);
      const S = rng.pick([100, 300, 1000, 3000]);
      const nu = 1.5e-5;
      const D = Dmm / 1000;
      const nut = (Cs * D) ** 2 * S;
      return {
        prompt: md`An LES of an air flow ($\nu = 1.5\times10^{-5}$ m²/s) uses the Smagorinsky model with $C_s = ${Cs}$ and filter width $\Delta = ${Dmm}$ mm. In one cell the resolved strain-rate magnitude is $|\bar S| = ${S}$ s⁻¹. What is the ratio of the subgrid eddy viscosity to the molecular viscosity, $\nu_r/\nu$?`,
        answerLabel: "ν_r/ν =",
        answer: { type: "numeric", value: nut / nu, relTol: 0.01 },
        hints: [md`Smagorinsky: $\nu_r = (C_s\Delta)^2|\bar S|$, a mixing length $C_s\Delta$ times a velocity $C_s\Delta|\bar S|$.`, md`Use $\Delta$ in metres.`],
        solution: [
          md`$C_s\Delta = ${Cs}\times ${D} = ${fmt(Cs * D, 3)}$ m, so $\nu_r = (${fmt(Cs * D, 3)})^2\times ${S} = ${fmt(nut, 3)}$ m²/s.`,
          md`$\nu_r/\nu = ${fmt(nut, 3)}/1.5\times10^{-5} = ${fmt(nut / nu, 3)}$.`,
          nut / nu > 1
            ? "The subgrid model dominates the momentum diffusion at the grid scale: the resolved eddies lose energy mainly through it, which is its job when the filter lies in the inertial range."
            : "The eddy viscosity is below the molecular one: the grid is nearly fine enough to resolve the dissipation itself, and the LES is approaching a DNS here.",
        ],
        misconceptions: [
          { value: (Cs * D * S) / nu, errorType: "algebraic", message: "The length C_sΔ appears squared: ν_r = (C_sΔ)²|S̄|, which has units of m²/s." },
          { value: (D * D * S) / nu, errorType: "algebraic", message: "The Smagorinsky constant multiplies Δ inside the square: (C_sΔ)²." },
        ],
      };
    },
  },
  {
    id: "lesdns-cost-scaling",
    conceptId: "les-and-dns",
    kind: "standard",
    difficulty: 2,
    context: "how DNS cost grows with Reynolds number",
    generate(rng) {
      const r = rng.pick([2, 3, 4, 5, 10]);
      const H = rng.pick([1e4, 5e4, 2e5]);
      const cost = H * r ** 3;
      return {
        prompt: md`A DNS of isotropic turbulence costs ${fmt(H, 2)} core-hours. Roughly how many core-hours would the same simulation need at ${r} times the Reynolds number, keeping the same resolution relative to η and the same simulated time in large-eddy turnovers?`,
        answerLabel: "core-hours ≈",
        answer: { type: "numeric", value: cost, relTol: 0.02 },
        hints: [md`Grid points: $(L/\eta)^3 \sim Re^{9/4}$. Time steps: the step must resolve the smallest eddies as they are swept past, $\Delta t \sim \eta/u'$, so steps $\sim L/\eta \sim Re^{3/4}$.`, md`Cost $\sim Re^{9/4}\times Re^{3/4} = Re^3$.`],
        solution: [
          md`Grid points grow by $${r}^{9/4} = ${fmt(r ** 2.25, 3)}$ and the number of time steps by $${r}^{3/4} = ${fmt(r ** 0.75, 3)}$.`,
          md`Cost grows by $${r}^3 = ${r ** 3}$: about ${fmt(cost, 2)} core-hours.`,
          "This Re³ law is why DNS stays at modest Reynolds numbers: every tenfold increase in Re costs a thousandfold more computing, so full-scale vehicles and the atmosphere are out of reach.",
        ],
        misconceptions: [
          { value: H * r ** 2.25, errorType: "conceptual", message: "That counts only the grid points. The time step must shrink with η too, adding a factor Re^(3/4)." },
          { value: H * r, errorType: "conceptual", message: "DNS cost grows much faster than Re: the smallest scale η shrinks relative to L as Re^(−3/4), in three dimensions and in time." },
        ],
      };
    },
  },
  {
    id: "lesdns-dns-grid",
    conceptId: "les-and-dns",
    kind: "standard",
    difficulty: 3,
    context: "grid points for a DNS box",
    alsoExercises: ["turbulent-energy-spectrum"],
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const eps = rng.pick([0.1, 1, 10]);
      const Lb = rng.pick([0.05, 0.1, 0.2]);
      const eta = (fl.nu ** 3 / eps) ** 0.25;
      const nx = Lb / (2 * eta);
      const N = nx ** 3;
      return {
        prompt: md`You want a DNS of turbulence in ${fl.name} ($\nu = ${fmt(fl.nu, 2)}$ m²/s) dissipating $\varepsilon = ${eps}$ W/kg, in a cubic box of side ${Lb} m, with grid spacing $\Delta x = 2\eta$ (enough for a spectral code, $\kappa_{max}\eta \approx 1.5$). How many grid points does it need?`,
        answerLabel: "N =",
        answer: { type: "numeric", value: N, relTol: 0.03 },
        hints: [md`$\eta = (\nu^3/\varepsilon)^{1/4}$.`, md`Points per side $= L_{box}/(2\eta)$; cube it.`],
        solution: [
          md`$\eta = (${fmt(fl.nu, 2)}^3/${eps})^{1/4} = ${fmt(eta, 3)}$ m, so $\Delta x = ${fmt(2 * eta, 3)}$ m.`,
          md`Points per side $= ${Lb}/${fmt(2 * eta, 3)} = ${fmt(nx, 4)}$, so $N = ${fmt(nx, 4)}^3 = ${fmt(N, 3)}$.`,
          N > 1e12
            ? "That is at or beyond the scale of the largest simulations ever run; an LES or RANS model is the practical choice."
            : N > 1e9
              ? "That is a large run on a supercomputer."
              : "That is feasible on a modest cluster.",
        ],
        misconceptions: [
          { value: (Lb / eta) ** 3, errorType: "assumption", message: "The spacing is 2η, as stated, not η: that would need 8 times more points." },
          { value: nx, errorType: "conceptual", message: "That is the number of points along one side. A cube needs that number cubed." },
        ],
      };
    },
  },
  {
    id: "lesdns-sgs-equilibrium",
    conceptId: "les-and-dns",
    kind: "standard",
    difficulty: 3,
    context: "Smagorinsky viscosity when the subgrid dissipation balances ε",
    generate(rng) {
      const eps = rng.pick([0.5, 2, 10, 50]);
      const Dmm = rng.pick([1, 2, 5, 10]);
      const Cs = rng.pick([0.1, 0.17]);
      const D = Dmm / 1000;
      const nut = (Cs * D) ** (4 / 3) * eps ** (1 / 3);
      return {
        prompt: md`In an LES with the Smagorinsky model ($C_s = ${Cs}$, $\Delta = ${Dmm}$ mm), the filter lies in the inertial range, so the subgrid dissipation $\nu_r|\bar S|^2$ balances the flow's dissipation rate $\varepsilon = ${eps}$ W/kg. What is $\nu_r$?`,
        answerLabel: "ν_r =",
        answer: { type: "numeric", value: nut, unit: "m^2/s", relTol: 0.02 },
        hints: [md`With $\nu_r = (C_s\Delta)^2|\bar S|$, the balance reads $\varepsilon = (C_s\Delta)^2|\bar S|^3$.`, md`Solve for $|\bar S|$, then $\nu_r = (C_s\Delta)^{4/3}\varepsilon^{1/3}$.`],
        solution: [
          md`$|\bar S| = \left(\dfrac{\varepsilon}{(C_s\Delta)^2}\right)^{1/3} = ${fmt((eps / (Cs * D) ** 2) ** (1 / 3), 3)}$ s⁻¹.`,
          md`$\nu_r = (C_s\Delta)^2|\bar S| = (C_s\Delta)^{4/3}\varepsilon^{1/3} = ${fmt(nut, 3)}$ m²/s.`,
          md`The $\Delta^{4/3}$ dependence is the inertial-range signature: halving $\Delta$ cuts $\nu_r$ by $2^{4/3} = 2.5$, and the model switches itself off as the grid approaches the Kolmogorov scale.`,
        ],
        misconceptions: [
          { value: (Cs * D) ** (4 / 3) * eps, errorType: "algebraic", message: "ε = (C_sΔ)²|S̄|³ gives |S̄| ∝ ε^(1/3), so ν_r ∝ ε^(1/3), not ε." },
          { value: D ** (4 / 3) * eps ** (1 / 3), errorType: "algebraic", message: "Keep the Smagorinsky constant: the length scale is C_sΔ, not Δ." },
        ],
      };
    },
  },
  {
    id: "lesdns-concept",
    conceptId: "les-and-dns",
    kind: "conceptual",
    difficulty: 3,
    context: "what DNS, LES and RANS resolve and model",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "An LES resolves 80% of the turbulent kinetic energy. Roughly what share of the dissipation does it resolve at high Reynolds number?",
          options: ["Almost none: dissipation happens near η, far below the filter, so the subgrid model must supply it", "About 80%, the same as the energy", "All of it, because the large eddies set ε", "About 20%"],
          fb: ["Right. That is the subgrid model's main job: remove energy from the resolved scales at the rate ε.", "Energy and dissipation live at opposite ends of the spectrum.", "The large eddies set the rate, but the dissipating gradients are at the Kolmogorov scale.", "In Pope's model spectrum at Re_L = 10⁶, a filter resolving 80% of k resolves far less than 1% of ε."],
        },
        {
          prompt: "The standard Smagorinsky model with a constant C_s performs poorly near walls and in laminar regions because:",
          options: ["It gives an eddy viscosity wherever there is resolved strain, even where there is no turbulence, so it over-damps near walls and in transitional flow", "It has no free constant", "It ignores the resolved strain", "It is only valid for compressible flow"],
          fb: ["Right. Fixes include van Driest damping near walls and the dynamic procedure (Germano et al., 1991), which computes C_s locally from the resolved field.", "C_s is its one constant, which is the difficulty: no single value suits every flow.", "ν_r is proportional to the resolved strain magnitude.", "It is used mostly for incompressible flow."],
        },
        {
          prompt: "A designer needs the peak fluctuating load on a building from gusts. Why might RANS not be enough?",
          options: ["RANS averages away all fluctuations; it returns mean flow and statistics from a model, not the time history of gusts", "RANS cannot handle buildings", "RANS is more expensive than LES", "RANS ignores viscosity"],
          fb: ["Right. LES resolves the large, load-carrying eddies in time, at higher cost.", "RANS is widely used for mean wind loads on buildings.", "RANS is usually far cheaper.", "RANS keeps molecular viscosity and adds an eddy viscosity."],
        },
        {
          prompt: "Why does DNS need no turbulence model?",
          options: ["It resolves every scale down to η, so the Navier–Stokes equations are solved without averaging or filtering", "Its models are hidden inside the code", "It only simulates laminar flow", "It uses a coarser grid than LES"],
          fb: ["Right. Its only errors are numerical, which is why DNS data serve as reference solutions for model development.", "There is no closure: nothing is averaged or filtered.", "DNS simulates turbulence, at modest Re.", "It uses the finest grid of all."],
        },
        {
          prompt: "In an LES of a boundary layer at a much higher Reynolds number, why does the wall region dominate the cost unless a wall model is used?",
          options: ["The near-wall eddies scale with the viscous length ν/u_τ, which shrinks with Re, so resolving them needs ever more points", "The wall region has the largest eddies", "Walls need smaller time steps only in RANS", "The outer flow becomes laminar"],
          fb: ["Right. Wall-resolved LES grids grow like Re_x^(13/7) (Choi & Moin, 2012); wall-modelled LES, which resolves only the outer layer, like Re_x.", "Near the wall the energetic eddies are smallest.", "This is an LES issue.", "The outer flow stays turbulent."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask what each method resolves (all scales, large eddies only, or only the mean) and what it must model."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "lesdns-wall-transfer",
    conceptId: "les-and-dns",
    kind: "transfer",
    difficulty: 4,
    context: "wall-resolved versus wall-modelled LES from wind tunnel to flight",
    alsoExercises: ["wall-turbulence", "dimensional-analysis"],
    generate(rng) {
      const r = rng.pick([10, 20, 50, 100]);
      const g = r ** (6 / 7);
      return {
        prompt: md`A wall-resolved LES of a wing section at wind-tunnel Reynolds number is affordable. The full-scale wing flies at ${r} times that Reynolds number. Published estimates for a flat-plate boundary layer (Choi & Moin, 2012) give grid counts $N_{WR} \propto Re_x^{13/7}$ for wall-resolved LES and $N_{WM} \propto Re_x$ for wall-modelled LES. By what factor does the advantage of wall-modelled LES, the ratio $N_{WR}/N_{WM}$, grow between the two cases?`,
        answerLabel: "factor =",
        answer: { type: "numeric", value: g, relTol: 0.02 },
        hints: [md`$N_{WR}/N_{WM} \propto Re_x^{13/7 - 1}$.`, md`Raise ${r} to the power $6/7$.`],
        solution: [
          md`$N_{WR}/N_{WM} \propto Re_x^{13/7}/Re_x = Re_x^{6/7}$.`,
          md`Factor $= ${r}^{6/7} = ${fmt(g, 3)}$. The wall-resolved grid itself grows by $${r}^{13/7} = ${fmt(r ** (13 / 7), 3)}$, the wall-modelled one by ${r}.`,
          md`The wall-resolved grid must follow near-wall streaks whose size scales with $\nu/u_\tau$, which shrinks as Re grows ([[wall-turbulence]]); a wall model replaces that layer with the law of the wall, at the price of assuming it holds there, which is least safe in separation and strong pressure gradients.`,
        ],
        misconceptions: [
          { value: r ** (13 / 7), errorType: "conceptual", message: "That is the growth of the wall-resolved grid alone. The question asks how the ratio to the wall-modelled grid grows." },
          { value: r, errorType: "conceptual", message: "That is the growth of the wall-modelled grid. Divide the wall-resolved growth by it." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "les-and-dns",
  minutes: 55,
  objective: "Explain what DNS, LES and RANS resolve and model, estimate DNS grids and their Re³ cost, compute a Smagorinsky eddy viscosity, and judge which approach a problem can afford and what each gives up.",
  stages: [
    {
      kind: "motivation",
      title: "How much of the turbulence can we afford to compute?",
      body: md`The [[navier-stokes|Navier–Stokes equations]] describe turbulence completely, but solving them for every eddy means resolving everything from the size of the flow down to the [[turbulent-energy-spectrum|Kolmogorov scale]]. [[rans-modeling|RANS]] avoids that by averaging all fluctuations away and modelling their effect. Between the two extremes lies large-eddy simulation: compute the big, energetic, geometry-dependent eddies, and model only the small ones, which are more universal. Choosing among them is one of the most consequential decisions in computational fluid dynamics.`,
    },
    {
      kind: "intuition",
      title: "Resolve, filter or average",
      body: md`Think of the turbulence as a spectrum of eddy sizes.

- **DNS** resolves the whole spectrum. No model at all, but the grid must reach η, and η shrinks relative to the flow as the Reynolds number rises.
- **LES** blurs the flow with a filter of width Δ somewhere in the inertial range. Eddies larger than Δ are computed in time; the effect of the smaller ones, mainly draining energy at the rate ε, is modelled. Since the large eddies carry most of the energy and the small ones are nearly universal, the model's job is modest.
- **RANS** averages over everything. Only the mean flow is computed, and a model must represent all of the turbulence, including the large eddies that depend on the geometry.

The cost falls in that order, and so does the amount of physics computed rather than assumed.`,
      question: {
        type: "choice",
        prompt: "Which method gives you the time history of the large eddies shed behind a bridge deck, at a cost practical for design?",
        options: ["LES", "Steady RANS", "DNS at full scale", "None of them"],
        explanation: "LES resolves the large, unsteady eddies. Steady RANS gives only the mean, and a full-scale DNS is far beyond any computer.",
      },
    },
    {
      kind: "formal",
      title: "Filtering, the Smagorinsky model and the cost of resolution",
      body: md`**Filtering.** LES applies a spatial filter of width Δ, $\bar u_i(\mathbf x) = \int G(\mathbf r)\,u_i(\mathbf x - \mathbf r)\,d\mathbf r$ (in practice often the grid itself). The filtered momentum equation is
$$\frac{\partial\bar u_i}{\partial t} + \frac{\partial(\bar u_i\bar u_j)}{\partial x_j} = -\frac1\rho\frac{\partial\bar p}{\partial x_i} + \nu\nabla^2\bar u_i - \frac{\partial\tau^r_{ij}}{\partial x_j},\qquad \tau^r_{ij} = \overline{u_iu_j} - \bar u_i\bar u_j,$$
the same closure problem as RANS, but for the subgrid scales only.

**Smagorinsky model** (1963): $\tau^r_{ij} - \tfrac13\tau^r_{kk}\delta_{ij} = -2\nu_r\bar S_{ij}$ with
$$\nu_r = (C_s\Delta)^2|\bar S|,\qquad |\bar S| = \sqrt{2\bar S_{ij}\bar S_{ij}}.$$
Lilly's analysis for a filter in the inertial range gives $C_s = \frac1\pi\left(\frac{2}{3C}\right)^{3/4} \approx 0.17$ for $C = 1.5$; the constant is **empirical** in practice, about 0.1–0.2 (near 0.1 in channel flow), and the dynamic procedure of Germano et al. (1991) computes it locally. In equilibrium the subgrid dissipation equals ε, so $\nu_r = (C_s\Delta)^{4/3}\varepsilon^{1/3}$. Near walls it must be damped (van Driest) or replaced.

**DNS cost.** Grid spacing $\Delta x \approx 2\eta$ over a domain of size $\sim L$ needs $N \sim (L/\eta)^3 \sim Re^{9/4}$ points. The time step must follow the smallest eddies as the large ones sweep them past, $\Delta t \sim \eta/u'$, so a run of fixed length in large-eddy times needs $\sim L/\eta \sim Re^{3/4}$ steps. Total cost $\sim Re^3$: doubling Re costs 8 times more.

**LES cost.** Resolving about 80% of $k$ needs $\Delta \approx L/12$ (Pope's model spectrum at high Re), independent of Re away from walls. Near walls the energetic eddies scale with $\nu/u_\tau$: grid counts for a boundary layer grow like $Re_x^{13/7}$ for wall-resolved LES and $Re_x$ for wall-modelled LES, against $Re_x^{37/14}$ for DNS (Choi & Moin, 2012).

**What each trades away.** DNS: nothing but Reynolds number. LES: the physics below Δ (molecular mixing, small-scale intermittency, near-wall streaks unless resolved) is modelled, and results depend on the subgrid model and the grid. RANS: all unsteady information, and the results depend on a model calibrated for the large eddies of other flows; it is cheap and steady, and its grid is set by the geometry rather than by Re.`,
    },
    {
      kind: "visualize",
      title: "Cost against Reynolds number",
      simId: "turbulence-simulation-cost",
      params: { logRe: 4, frac: 1 },
      intro: md`An order-of-magnitude cost model with stated assumptions: a turbulent region four integral scales across, simulated for 50 large-eddy times. DNS resolves down to 2η; LES resolves the chosen share of $k$, using Pope's model spectrum to find Δ; RANS is a fixed steady grid. The lower panel shows the published growth exponents for wall-bounded flows.`,
      prediction: {
        type: "choice",
        prompt: "You raise Re_L from 10⁴ to 10⁶ with LES resolving 80% of k. What happens to the two costs?",
        options: ["DNS grows about a million-fold; LES hardly changes", "Both grow about a million-fold", "Both grow about a hundred-fold", "LES grows faster than DNS"],
        explanation: "DNS cost ∝ Re³: (10²)³ = 10⁶. Away from walls the LES filter is tied to L, not to η, so its cost barely depends on Re.",
      },
      explore: md`Watch the readout of the share of ε the LES resolves: tiny at high Re, which is the work the subgrid model does. Raise the resolved share from 80% to 95%: Δ shrinks several-fold and the cost, which grows like $\Delta^{-4}$, by orders of magnitude. Drop Re to $10^2$: the LES filter would be finer than 2η, so LES becomes DNS. In the lower panel, compare the slopes: walls make LES expensive unless a wall model takes over the inner layer.`,
    },
    {
      kind: "worked",
      title: "Worked example: DNS or LES for a box of turbulence?",
      problem: md`You want to simulate turbulence in air ($\nu = 1.5\times10^{-5}$ m²/s) dissipating $\varepsilon = 1$ W/kg, in a cube 0.2 m on a side whose integral scale $L = k^{3/2}/\varepsilon$ is about 50 mm (illustrative numbers). Compare a DNS with $\Delta x = 2\eta$ and an LES with $\Delta = 4$ mm ≈ L/12, and find the Smagorinsky viscosity of the LES.`,
      steps: [
        { label: "Kolmogorov scale", body: md`$\eta = (\nu^3/\varepsilon)^{1/4} = 0.241$ mm, so the DNS spacing is 0.482 mm.` },
        { label: "DNS grid", body: md`$0.2/0.000482 = 415$ points per side, $415^3 = 7.1\times10^7$ points.` },
        { label: "LES grid", body: md`$0.2/0.004 = 50$ points per side, $1.25\times10^5$ points: 570 times fewer. The time step can also be about $4/0.482 = 8.3$ times longer, so the LES is roughly 4700 times cheaper.` },
        { label: "Subgrid viscosity", body: md`With $C_s = 0.17$ in equilibrium, $\nu_r = (C_s\Delta)^{4/3}\varepsilon^{1/3} = (6.8\times10^{-4})^{4/3}\times1 = 6.0\times10^{-5}$ m²/s, four times the molecular viscosity.` },
        { label: "What is lost", body: md`The LES resolves about 80% of $k$ but almost none of ε: everything below 4 mm, including the 0.24 mm dissipating eddies, exists only through $\nu_r$.` },
      ],
      takeaway: "DNS grids are fixed by η and grow like Re^(9/4) (cost like Re³); LES grids are fixed by L away from walls; the price of LES is that the small scales become a model.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lesdns-smagorinsky" },
    { kind: "independent", title: "On your own", templateIds: ["lesdns-cost-scaling", "lesdns-dns-grid", "lesdns-sgs-equilibrium", "lesdns-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Compare DNS, LES and RANS: what each resolves and models, how LES filters the equations and closes them with the Smagorinsky model, why DNS cost grows like Re³, and what each approach gives up.",
      keyIdeas: [
        "DNS resolves all scales to η, no model; N ~ Re^(9/4), steps ~ Re^(3/4), cost ~ Re³",
        "LES filters at Δ in the inertial range; the subgrid stress is the filtered product minus the product of filtered velocities",
        "Smagorinsky ν_r = (C_sΔ)²|S̄|, C_s ≈ 0.1–0.2 empirical (Lilly 0.17), dynamic procedure",
        "LES resolves most energy, almost no dissipation; cost independent of Re away from walls",
        "Walls: wall-resolved LES ~ Re^(13/7), wall-modelled ~ Re",
        "RANS models all turbulence; cheap, steady, no unsteady information, model-dependent",
      ],
      modelAnswer: md`DNS solves the Navier–Stokes equations on a grid fine enough to resolve the Kolmogorov scale, so it needs no model; its grid grows like $(L/\eta)^3 \sim Re^{9/4}$ and its time steps like $Re^{3/4}$, so its cost grows like $Re^3$ and it is limited to modest Reynolds numbers. LES filters the equations at a width Δ in the inertial range, computes the large eddies in time and models the subgrid stress $\tau^r_{ij} = \overline{u_iu_j} - \bar u_i\bar u_j$, most often with the Smagorinsky eddy viscosity $\nu_r = (C_s\Delta)^2|\bar S|$, whose constant is empirical (about 0.1–0.2, 0.17 from Lilly's inertial-range analysis) or computed dynamically. A filter resolving about 80% of the energy resolves almost none of the dissipation, which is the model's job, and away from walls the LES cost hardly depends on Re; near walls, resolving the streaks makes the grid grow like $Re_x^{13/7}$ unless a wall model is used. RANS averages away all fluctuations and models the whole turbulence, so it is cheap and steady but gives no unsteady information and depends on its model's calibration. DNS gives up only Reynolds number; LES gives up the small scales; RANS gives up the turbulence itself.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- DNS databases of channels, pipes and isotropic turbulence are the references against which [[rans-modeling|RANS models]] and subgrid models are calibrated.
- LES is used for combustion, jet noise, wind loads on buildings and urban dispersion, where unsteady large eddies matter.
- Hybrid methods run RANS in attached boundary layers and LES in separated regions, as a compromise for aircraft and cars.
- The [[cfd-workflow|CFD workflow]], including verification and validation, applies to all three, and LES and DNS also need long runs for converged [[turbulence-statistics|statistics]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lesdns-dns-grid", "lesdns-sgs-equilibrium", "lesdns-wall-transfer"], count: 3, pass: 2 / 3 },
  ],
};
