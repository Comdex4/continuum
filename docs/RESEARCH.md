# Learning Science Research

This document records the evidence Continuum's design is built on, and, for every principle, the concrete mechanic that implements it. The guiding rule: **optimize for durable, transferable understanding, not for time-on-platform.** Where the evidence is mixed or context-dependent, that is stated.

> Citations are to the primary literature and major reviews. They were compiled from the author's knowledge of the field rather than from a fresh database search; before publishing claims externally, verify page-level details. A good single entry point is Dunlosky et al. (2013), which rates ten common techniques by strength of evidence.

---

## 1. The principles, the evidence, and the mechanic

### 1.1 Retrieval practice (active recall) and the testing effect

**Evidence.** Retrieving information from memory strengthens it more than re-studying it. Roediger & Karpicke (2006) found that students who took recall tests on a passage remembered substantially more a week later than students who re-read it, even though re-readers felt more confident. Karpicke & Blunt (2011) found retrieval practice beat elaborative concept mapping on later inference questions. Dunlosky et al. (2013) rate practice testing as one of only two "high utility" techniques. Butler (2010) showed retrieval practice improves *transfer* to new inferential questions, not only verbatim recall.

**Continuum mechanic.**
- Every lesson ends with a **Recall** stage: the explanation is hidden and the learner must reconstruct it (free-recall prompt, then self-comparison against the model answer).
- Reviews are **never flashcard flips of the lesson text** for concepts: a concept review generates a *fresh problem* from that concept's templates, so retrieval is of the skill, not of a sentence.
- Re-reading is available, but the product never counts it as evidence of knowing.

### 1.2 Spaced repetition

**Evidence.** Distributing practice over time produces far better long-term retention than massing it (Cepeda et al., 2006, meta-analysis of 317 experiments; Cepeda et al., 2008, showed the optimal gap scales with the desired retention interval). Modern schedulers model memory explicitly. **FSRS** (Free Spaced Repetition Scheduler; Ye, Su & Cao, 2022, KDD; Su et al., 2023, IEEE TKDE) models each item with *difficulty*, *stability* and *retrievability* (DSR model) and, on large Anki datasets, predicts recall better than SM-2 at fewer reviews for the same retention.

**Continuum mechanic.**
- Each concept has an FSRS card (`ts-fsrs`). Flashcards made from notes have their own cards.
- Default desired retention is 0.90, user-adjustable.
- The rating for a concept review is **derived from performance**, not self-reported alone: incorrect → *Again*, correct with hints → *Hard*, correct → *Good*, correct, fast and confident → *Easy*.
- The universe dims stars as predicted retrievability falls, making forgetting visible.

### 1.3 Interleaving

**Evidence.** Mixing problem types in practice improves the ability to *choose* a strategy, a skill blocked practice never trains (Rohrer & Taylor, 2007; Kornell & Bjork, 2008 for category learning; Rohrer, Dedrick & Stershic, 2015, classroom mathematics). Interleaving feels harder and learners usually prefer blocking, a classic metacognitive illusion.

**Continuum mechanic.**
- Daily review and mixed practice sessions interleave concepts that are *confusable* (e.g. continuity vs. Bernoulli vs. hydrostatics) rather than presenting one topic per block.
- Lesson-internal practice stays blocked (new material benefits from blocking first), then interleaving begins once a concept reaches *Developing*.

### 1.4 Scaffolding, worked examples, and fading

**Evidence.** For novices, studying worked examples beats solving equivalent problems (Sweller & Cooper, 1985; the *worked-example effect*). As expertise grows, the advantage reverses (*expertise reversal effect*, Kalyuga et al., 2003), so support must be removed. *Fading* (completion problems where steps are progressively left to the learner) bridges the two (Renkl & Atkinson, 2003; Renkl, Atkinson, Maier & Staley, 2002). Scaffolding as a term comes from Wood, Bruner & Ross (1976).

**Continuum mechanic.**
- Lesson sequence: **Worked example → Guided practice (with stepwise hints, some steps pre-filled) → Independent practice (no hints by default)**.
- Hint use is recorded and reduces the evidence weight of a correct answer.
- The practice engine adapts the *support level*, not only difficulty: a learner who is *Proficient* gets no hint affordance until they submit once.

### 1.5 Cognitive load theory

**Evidence.** Working memory is severely limited; instruction should minimize *extraneous* load (split attention, redundancy, irrelevant detail) so capacity goes to the *intrinsic* complexity of the material (Sweller, 1988; Sweller, van Merriënboer & Paas, 1998, 2019). Mayer's multimedia principles (Mayer, 2009) operationalize this: coherence, signaling, contiguity, segmenting.

**Continuum mechanic.**
- Bite-sized lessons (3–10 minutes), each with one core idea.
- **Progressive reveal**: a lesson is a sequence of small stages, not a page. Text blocks are short.
- Equations sit next to the visual they describe (spatial contiguity); simulation readouts use the same symbols as the formal stage.
- Unknown terms are links that open a *branch* rather than inline digressions, so the main line stays clean (segmenting + learner control).

### 1.6 Mastery learning

**Evidence.** Requiring demonstrated mastery before progressing, with corrective feedback, produces large gains (Bloom, 1984; Kulik, Kulik & Bangert-Drowns, 1990, meta-analysis, average effect around 0.5 SD). Knowledge-tracing models (Corbett & Anderson, 1995) estimate mastery from performance sequences.

**Continuum mechanic.**
- Mastery states: *Never encountered → Introduced → Developing → Familiar → Proficient → Mastered*, plus an orthogonal *Due for review* flag.
- **Completing a lesson only moves a concept to Introduced or Developing.** *Proficient* requires independent correct solutions including at least one transfer problem; *Mastered* additionally requires a successful **delayed** review (≥ 3 days after first proficiency).
- The learner can **test out** of prerequisites with a diagnostic, so mastery-gating never forces redundant work.

### 1.7 Desirable difficulties

**Evidence.** Conditions that slow apparent learning, such as spacing, interleaving, retrieval, and generation, often improve long-term retention and transfer (Bjork, 1994; Bjork & Bjork, 2011). Performance during learning is a poor index of learning.

**Continuum mechanic.**
- The dashboard reports *retention* and *delayed* performance, not streaks or minutes.
- **Prediction before simulation** (generation effect): the learner commits to a prediction before seeing the result.

### 1.8 The Feynman technique, self-explanation, and teach-back

**Evidence.** Prompting learners to explain material to themselves improves understanding (Chi, de Leeuw, Chiu & LaVancher, 1994; Chi et al., 1989). Explaining to others ("learning by teaching", Fiorella & Mayer, 2013) has similar benefits. Self-explanation is rated "moderate utility" by Dunlosky et al.

**Continuum mechanic.**
- **Teach Back** tutor mode: the learner explains a concept in plain language; the AI grades it against a rubric of key ideas and probes gaps.
- Lesson Recall stage asks for an explanation, not just a formula.
- Without an AI key, the learner self-grades against a model explanation and key-idea checklist (honest fallback).

### 1.9 Deliberate practice

**Evidence.** Expertise develops through effortful practice targeted at specific weaknesses with immediate feedback (Ericsson, Krampe & Tesch-Römer, 1993). Its share of variance in performance varies widely across domains (Macnamara et al., 2014), but the targeting principle is robust.

**Continuum mechanic.**
- The practice engine classifies errors (sign, unit, arithmetic, conceptual, misconception-specific) and **selects the next problem to target the most frequent recent error type**.

### 1.10 Feedback: immediate and delayed

**Evidence.** Feedback is among the strongest influences on learning, but its effect depends on type: task and process feedback help; praise does not (Hattie & Timperley, 2007; Kluger & DeNisi, 1996). Delayed feedback can outperform immediate feedback for retention in some test settings (Butler, Karpicke & Roediger, 2007), while immediate feedback helps during initial skill acquisition.

**Continuum mechanic.**
- Practice: immediate, specific feedback that names the error type and the step where it likely occurred.
- Exams: feedback is withheld until submission (delayed), then a detailed breakdown.
- Feedback copy never praises the person; it describes the work.

### 1.11 Dual coding and visualization

**Evidence.** Combining verbal and visual representations improves learning when they are integrated rather than redundant (Paivio, 1986; Mayer, 2009). Interactive simulations improve conceptual understanding when structured with guidance and prediction (de Jong & van Joolingen, 1998; Wieman, Adams & Perkins, 2008 on PhET).

**Continuum mechanic.**
- Every authored lesson has an **interactive visualization** stage bound to the same variables as the equations.
- Simulations follow the PhET-style guidance pattern: predict → manipulate → observe → explain.

### 1.12 Socratic questioning and tutoring

**Evidence.** Human one-on-one tutoring produces large gains (Bloom's "2 sigma", 1984, though later estimates are smaller); VanLehn (2011) found step-level intelligent tutoring systems nearly as effective as human tutors (d ≈ 0.76 vs 0.79). Effective tutors prompt, hint, and let the student do the work.

**Continuum mechanic.**
- The default tutor mode is **Socratic**: it asks the next guiding question and gives the smallest useful hint. The learner can always escalate to "Explain" or "Show full solution".
- The tutor receives the learner's mastery profile, recent mistakes and the current lesson stage, so it adapts to what they actually know.

### 1.13 Transfer

**Evidence.** Transfer to unfamiliar problems is hard and does not happen automatically (Barnett & Ceci, 2002). It improves with varied practice (Schmidt & Bjork, 1992), comparison of multiple examples (Gentner, Loewenstein & Thompson, 2003), and abstraction of underlying principles.

**Continuum mechanic.**
- Problem templates vary **context and structure**, not just numbers (e.g. continuity in a garden hose, an artery, a river, and a jet engine inlet).
- Each concept has **transfer** templates that combine it with another concept; *Proficient* requires success on one.
- Lessons end with a **real-world application** stage.

### 1.14 Metacognition and calibration

**Evidence.** Learners are often poorly calibrated about what they know (Kruger & Dunning, 1999; Bjork, Dunlosky & Kornell, 2013). Judgments of learning made immediately after study are inflated; delayed judgments are more accurate.

**Continuum mechanic.**
- Before submitting answers, learners can rate confidence (1–3). The knowledge profile tracks **calibration** (confidence vs. correctness) and surfaces over-confidence on the dashboard.
- Mastery claims are based on delayed performance, protecting against the fluency illusion.

### 1.15 Productive failure and prediction

**Evidence.** Attempting a problem before instruction can improve conceptual understanding and transfer (Kapur, 2008, 2014), provided the initial attempt is followed by consolidation. Making predictions before demonstrations increases learning from them (Crouch et al., 2004).

**Continuum mechanic.**
- Simulations require a prediction before revealing results.
- Lessons begin with *Motivation*, which often poses a puzzle the learner cannot yet solve.

---

## 2. What we deliberately avoid

| Pattern | Why it is avoided |
|---|---|
| Streaks, XP, leaderboards as primary motivators | They reward showing up and can crowd out intrinsic motivation (Deci, Koestner & Ryan, 1999). Progress is shown as *knowledge*: stars, mastery and retention. |
| "Learning styles" matching | No good evidence that matching modality to a declared style helps (Pashler, McDaniel, Rohrer & Bjork, 2008). We use dual coding for everyone. |
| Highlighting and re-reading as study modes | Rated low utility (Dunlosky et al., 2013). Highlighting exists only to *act on* text (explain, branch, note). |
| Counting lesson completion as mastery | Immediate performance overstates learning (Soderstrom & Bjork, 2015). |
| Unverified AI-generated answers | LLMs make arithmetic and algebra errors. Answers are checked by deterministic code wherever possible. |

---

## 3. Evidence-to-feature matrix

| Principle | Primary features |
|---|---|
| Retrieval practice | Recall stage, generated-problem reviews, exams |
| Spacing | FSRS scheduler, daily review queue, star dimming |
| Interleaving | Mixed practice sessions, confusable-concept review mixing |
| Worked examples and fading | Worked → Guided → Independent lesson stages, hint economy |
| Cognitive load | 3–10 minute lessons, progressive reveal, branching instead of digressions |
| Mastery learning | Six-level mastery model, delayed-recall requirement, diagnostics and test-out |
| Desirable difficulties | Prediction-first sims, retention-based metrics |
| Self-explanation | Teach Back mode, explain-in-your-own-words recall |
| Deliberate practice | Error classification and targeted problem selection |
| Feedback | Specific immediate feedback in practice; delayed feedback in exams |
| Dual coding | Equation and visualization bound to the same variables |
| Socratic tutoring | Default tutor mode, hint ladder, context-aware tutor |
| Transfer | Context-varied templates, transfer problems, application stage |
| Metacognition | Confidence ratings, calibration metric |
| Productive failure | Motivation puzzles, predict-then-observe |

---

## 4. References

- Barnett, S. M., & Ceci, S. J. (2002). When and where do we apply what we learn? A taxonomy for far transfer. *Psychological Bulletin, 128*(4), 612–637.
- Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In J. Metcalfe & A. Shimamura (Eds.), *Metacognition: Knowing about knowing* (pp. 185–205). MIT Press.
- Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. In *Psychology and the real world* (pp. 56–64). Worth.
- Bjork, R. A., Dunlosky, J., & Kornell, N. (2013). Self-regulated learning: Beliefs, techniques, and illusions. *Annual Review of Psychology, 64*, 417–444.
- Bloom, B. S. (1984). The 2 sigma problem. *Educational Researcher, 13*(6), 4–16.
- Butler, A. C. (2010). Repeated testing produces superior transfer of learning relative to repeated studying. *JEP: Learning, Memory, and Cognition, 36*(5), 1118–1133.
- Butler, A. C., Karpicke, J. D., & Roediger, H. L. (2007). The effect of type and timing of feedback on learning from multiple-choice tests. *JEP: Applied, 13*(4), 273–281.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380.
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science, 19*(11), 1095–1102.
- Chi, M. T. H., de Leeuw, N., Chiu, M.-H., & LaVancher, C. (1994). Eliciting self-explanations improves understanding. *Cognitive Science, 18*(3), 439–477.
- Corbett, A. T., & Anderson, J. R. (1995). Knowledge tracing: Modeling the acquisition of procedural knowledge. *User Modeling and User-Adapted Interaction, 4*(4), 253–278.
- Crouch, C. H., Fagen, A. P., Callan, J. P., & Mazur, E. (2004). Classroom demonstrations: Learning tools or entertainment? *American Journal of Physics, 72*(6), 835–838.
- de Jong, T., & van Joolingen, W. R. (1998). Scientific discovery learning with computer simulations of conceptual domains. *Review of Educational Research, 68*(2), 179–201.
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627–668.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest, 14*(1), 4–58.
- Ericsson, K. A., Krampe, R. T., & Tesch-Römer, C. (1993). The role of deliberate practice in the acquisition of expert performance. *Psychological Review, 100*(3), 363–406.
- Fiorella, L., & Mayer, R. E. (2013). The relative benefits of learning by teaching and teaching expectancy. *Contemporary Educational Psychology, 38*(4), 281–288.
- Gentner, D., Loewenstein, J., & Thompson, L. (2003). Learning and transfer: A general role for analogical encoding. *Journal of Educational Psychology, 95*(2), 393–408.
- Hattie, J., & Timperley, H. (2007). The power of feedback. *Review of Educational Research, 77*(1), 81–112.
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist, 38*(1), 23–31.
- Kapur, M. (2008). Productive failure. *Cognition and Instruction, 26*(3), 379–424.
- Karpicke, J. D., & Blunt, J. R. (2011). Retrieval practice produces more learning than elaborative studying with concept mapping. *Science, 331*(6018), 772–775.
- Kornell, N., & Bjork, R. A. (2008). Learning concepts and categories: Is spacing the "enemy of induction"? *Psychological Science, 19*(6), 585–592.
- Kulik, C.-L. C., Kulik, J. A., & Bangert-Drowns, R. L. (1990). Effectiveness of mastery learning programs: A meta-analysis. *Review of Educational Research, 60*(2), 265–299.
- Mayer, R. E. (2009). *Multimedia learning* (2nd ed.). Cambridge University Press.
- Paivio, A. (1986). *Mental representations: A dual coding approach*. Oxford University Press.
- Pashler, H., McDaniel, M., Rohrer, D., & Bjork, R. (2008). Learning styles: Concepts and evidence. *Psychological Science in the Public Interest, 9*(3), 105–119.
- Renkl, A., & Atkinson, R. K. (2003). Structuring the transition from example study to problem solving in cognitive skill acquisition. *Educational Psychologist, 38*(1), 15–22.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science, 17*(3), 249–255.
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science, 35*(6), 481–498.
- Soderstrom, N. C., & Bjork, R. A. (2015). Learning versus performance: An integrative review. *Perspectives on Psychological Science, 10*(2), 176–199.
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science, 12*(2), 257–285.
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction, 2*(1), 59–89.
- VanLehn, K. (2011). The relative effectiveness of human tutoring, intelligent tutoring systems, and other tutoring systems. *Educational Psychologist, 46*(4), 197–221.
- Wieman, C. E., Adams, W. K., & Perkins, K. K. (2008). PhET: Simulations that enhance learning. *Science, 322*(5902), 682–683.
- Wood, D., Bruner, J. S., & Ross, G. (1976). The role of tutoring in problem solving. *Journal of Child Psychology and Psychiatry, 17*(2), 89–100.
- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of KDD 2022*, 4381–4390.
