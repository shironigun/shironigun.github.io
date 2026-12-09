> **Applied 10 Dec 2026:** the core and recommended picks are attached to SF-01, AI-12, AI-13, AI-14, AI-16, AI-21, EV-02, PM-13 and EV-05, most of them on the topic they teach. The 20 DeepLearning.AI courses previously marked Pro now link to learn.deeplearning.ai and are marked free, with a note that graded labs, quizzes and certificates need Pro.

# Math and statistics sources for the AI PM roadmap (verified 9 Dec 2026)

## How things were verified

- **oEmbed**: the YouTube oEmbed API (`youtube.com/oembed?url=...`) returned the exact video title and channel for that video ID. This is stronger than a search-result match.
- **HTTP 200 + title**: the URL was fetched with curl and returned HTTP 200, and the page `<title>` matched.
- **Outline**: the lesson name was read from the course's own outline data on learn.deeplearning.ai, the "Access as Audit" button was seen on the page, and the course page returned 200.
- **WebFetch**: the page content was read and checked against the claim.

All items are free. "Login" means a free account is needed.

## Access in 2026 (DeepLearning.AI and Coursera)

- **Coursera audit has gone.** Coursera's own blog post "Introducing Coursera's new course preview experience" (8 Aug 2025) says the new preview "replaces the audit experience". Free access is now the **first module only**; the rest needs a subscription or financial aid. Do not send him to Coursera for the free path.
- **DeepLearning.AI's own platform still offers free access.** Both learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science and /specializations/machine-learning show "Start 7-day Free Trial" **and "Access as Audit"**. DLAI's "Introducing DeepLearning.AI Pro" post says "All of DeepLearning.AI's course videos remain free to view on our platform". Pro (paid) adds graded labs, quizzes and certificates.
- **Short courses** (How Transformer LLMs Work, Embedding Models, Vector Databases, Understanding and Applying Text Embeddings) also show "Access as Audit": the videos are free with a free login, and the labs and certificate are Pro.
- **Recommendation:** link to learn.deeplearning.ai, not Coursera, and say "free to audit (videos) with a free DeepLearning.AI account".

Specialization URLs (HTTP 200 + title):
- M4ML: https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science
- Machine Learning Specialization: https://learn.deeplearning.ai/specializations/machine-learning

---

## 1. Statistics for decisions

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Describing data: histograms | StatQuest | StatQuest: Histograms, Clearly Explained | https://www.youtube.com/watch?v=qBigTkBLU6g | Free | oEmbed | core | A short, visual intro to reading a distribution. |
| Mean, variance, SD | StatQuest | Calculating the Mean, Variance and Standard Deviation, Clearly Explained!!! | https://www.youtube.com/watch?v=SzZ6GpcfoQY | Free | oEmbed | core | What "spread" means, in plain terms. |
| Sample vs population | StatQuest | Population and Estimated Parameters, Clearly Explained!!! | https://www.youtube.com/watch?v=vikkiwjQqfU | Free | oEmbed | recommended | Why every eval score is an estimate. |
| Mean/median/SD (interactive) | DeepLearning.AI M4ML, Course 3 Week 2 | "Interactive Tool: Mean, median and standard deviation" (also "Other measures of central tendency: median and mode", "Quantiles and Box-Plots") | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | visual | Drag points and watch mean and median react to outliers. |
| Expectation and variance (interactive) | Seeing Theory, Basic Probability ch. | Expectation / Variance sections | https://seeing-theory.brown.edu/basic-probability/index.html#section2 | Free | HTTP 200 + title; section headings read | visual | Specific chapter of a site already on the roadmap. |
| Normal distribution | StatQuest | The Normal Distribution, Clearly Explained!!! | https://www.youtube.com/watch?v=rzFX5NWojp0 | Free | oEmbed | optional | Background for CLT and CIs. |
| Conditional probability | StatQuest | Conditional Probabilities, Clearly Explained!!! | https://www.youtube.com/watch?v=_IgyaD7vOOA | Free | oEmbed | core | The basis for base rates and precision. |
| Conditional probability (interactive) | Setosa Explained Visually | Conditional probability explained visually | https://setosa.io/ev/conditional-probability/ | Free | HTTP 200 + title | visual | Falling-balls simulation of P(A given B). |
| Conditional probability (interactive) | Seeing Theory, Compound Probability ch. | Conditional Probability section | https://seeing-theory.brown.edu/compound-probability/index.html#section3 | Free | HTTP 200 + title; heading read | visual (alt) | An alternative to Setosa. |
| Base rates + Bayes | 3Blue1Brown | The medical test paradox, and redesigning Bayes' rule | https://www.3blue1brown.com/lessons/better-bayes (YouTube: https://www.youtube.com/watch?v=lG4VkPoG3ko) | Free | HTTP 200 + title; oEmbed | **core** | The best base-rate video there is. Maps straight onto "a 95% accurate judge flags a rare failure". |
| Bayes' theorem | 3Blue1Brown | Bayes theorem, the geometry of changing beliefs | https://www.3blue1brown.com/lessons/bayes-theorem (YouTube: https://www.youtube.com/watch?v=HZGCoVF3YvM) | Free | HTTP 200 + title; oEmbed | core | Area-based intuition, no formula memorising. |
| Bayes' theorem | StatQuest | Bayes' Theorem, Clearly Explained!!!! | https://www.youtube.com/watch?v=9wCnvr7Xw4E | Free | oEmbed | recommended | The StatQuest version, if he prefers it. |
| Bayes (interactive) | Seeing Theory, Bayesian Inference ch. | Bayes' Theorem section | https://seeing-theory.brown.edu/bayesian-inference/index.html#section1 | Free | HTTP 200 + title; heading read | visual | Specific chapter. |
| Expected value | StatQuest | Expected Values, Main Ideas!!! | https://www.youtube.com/watch?v=KLs_7b7SKi4 | Free | oEmbed | core | The PM decision tool: cost of errors times their probability. |
| Sampling distribution + CLT | StatQuest | The Central Limit Theorem, Clearly Explained!!! | https://www.youtube.com/watch?v=YAlJCEDH2uY | Free | oEmbed | core | Why averages of noisy samples behave predictably. |
| CLT (deeper, visual) | 3Blue1Brown | But what is the Central Limit Theorem? | https://www.3blue1brown.com/lessons/clt (YouTube: https://www.youtube.com/watch?v=zeJD6dqJ5lo) | Free | HTTP 200 + title; oEmbed | optional | Beautiful, but longer than a PM needs. |
| Sampling distribution / CLT (interactive) | Seeing Theory, Probability Distributions ch. | Central Limit Theorem section | https://seeing-theory.brown.edu/probability-distributions/index.html#section3 | Free | HTTP 200 + title; heading read | visual | Draw samples and watch the sampling distribution form. |
| Standard error | StatQuest | Standard Deviation vs Standard Error, Clearly Explained!!! | https://www.youtube.com/watch?v=A82brFpdr9g | Free | oEmbed | **core** | The single most-confused pair; it underpins every error bar. |
| Bootstrap | StatQuest | Bootstrapping Main Ideas!!! | https://www.youtube.com/watch?v=Xz0x-8-cgaQ | Free | oEmbed | recommended | How agents put CIs on any metric. |
| Bootstrap (interactive) | Seeing Theory, Frequentist Inference ch. | The Bootstrap section | https://seeing-theory.brown.edu/frequentist-inference/index.html#section3 | Free | HTTP 200 + title; heading read | visual | Resample by clicking. |
| Confidence intervals | StatQuest | Confidence Intervals, Clearly Explained!!! | https://www.youtube.com/watch?v=TqOeMYtOc1w | Free | oEmbed | **core** | Pairs with the R Psychologist CI page already on the roadmap. |
| Confidence intervals (interactive) | Seeing Theory, Frequentist Inference ch. | Confidence Interval section | https://seeing-theory.brown.edu/frequentist-inference/index.html#section2 | Free | HTTP 200 + title; heading read | visual | Specific chapter. |
| Confidence intervals (course) | DeepLearning.AI M4ML, Course 3 Week 4, Lesson 1 | "Confidence Intervals - Overview", "Difference Between Confidence and Probability", "Interactive Tool: Confidence Intervals" | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | Use instead if he wants the structured course. |
| p-values | StatQuest | p-values: What they are and how to interpret them | https://www.youtube.com/watch?v=vemZtEM63GY | Free | oEmbed | **core** | Interpretation only. Skip the follow-up "How to calculate p-values" (JQc3yx0-Q9E). |
| p-values (interactive) | R Psychologist | Understanding p-values | https://rpsychologist.com/pvalue/ | Free | HTTP 200 + title | visual | Not on the roadmap yet. Shows how p-values are distributed under the null and under a true effect. |
| Hypothesis tests | StatQuest | Hypothesis Testing and The Null Hypothesis, Clearly Explained!!! | https://www.youtube.com/watch?v=0oc49DyA3hU | Free | oEmbed | recommended | The logic of "reject or fail to reject". |
| Type I / II errors | DeepLearning.AI M4ML, Course 3 Week 4, Lesson 2 | "Type I and Type II errors" (also "Power of a Test") | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | recommended | StatQuest has no standalone video. The power video below also covers these errors. |
| Statistical power | StatQuest | Statistical Power, Clearly Explained!!! | https://www.youtube.com/watch?v=Rsc5znwR5FA | Free | oEmbed | **core** | Why small evals and tests miss real effects. |
| Power analysis / sample size | StatQuest | Power Analysis, Clearly Explained!!! | https://www.youtube.com/watch?v=VX_M3tIyiYk | Free | oEmbed | core | Links effect size, n and power. Use it with Evan Miller's calculator. |
| Multiple comparisons / p-hacking | StatQuest | p-hacking: What it is and how to avoid it! | https://www.youtube.com/watch?v=HDCOUXE3HMM | Free | oEmbed | **core** | Slicing dashboards until something is "significant". |
| Multiple comparisons | StatQuest | False Discovery Rates, FDR, clearly explained | https://www.youtube.com/watch?v=K8LQSvtjcEo | Free | oEmbed | optional | The fix (Benjamini-Hochberg), at concept level. |
| Multiple comparisons (visual) | xkcd | xkcd: Significant (#882, jelly beans) | https://xkcd.com/882/ | Free | HTTP 200 + title | visual | The one-glance version. |
| p-hacking (interactive) | FiveThirtyEight | "Hack Your Way To Scientific Glory" | archived: http://web.archive.org/web/20250304055507/https://projects.fivethirtyeight.com/p-hacking/ | Free | The live URL now redirects to ABC News (538 has closed). A Wayback snapshot exists (archive.org API), but I did not check that the interactive still runs there. | optional (unverified) | Excellent when it works. Do not link the dead live URL. |
| Effect size (interactive) | R Psychologist | Interpreting Cohen's d Effect Size | https://rpsychologist.com/cohend/ | Free | HTTP 200 + title | recommended | Drag d and see the overlap. "Significant" is not the same as "big". |
| Correlation (interactive) | R Psychologist | Interpreting Correlations | https://rpsychologist.com/correlation/ | Free | HTTP 200 + title | visual | Slider for r, with scatter plots. |
| Correlation | StatQuest | Pearson's Correlation, Clearly Explained!!! | https://www.youtube.com/watch?v=xZ_z8KWkhXE | Free | oEmbed | optional | Only if r values show up in his work. |
| Correlation vs causation | CrashCourse | Correlation Doesn't Equal Causation: Crash Course Statistics #8 | https://www.youtube.com/watch?v=GtV-VYdNt_g | Free | oEmbed (ID taken from thecrashcourse.com embed) | core | StatQuest has no dedicated video. This is the clearest short one. |
| Confounding / why randomise | CrashCourse | Controlled Experiments: Crash Course Statistics #9 | https://www.youtube.com/watch?v=kkBDa-ICvyY | Free | oEmbed | core | Confounding explains why A/B tests beat before/after comparisons. |
| Spurious correlation (fun) | Tyler Vigen | Spurious Correlations | https://www.tylervigen.com/spurious-correlations | Free | HTTP 200 + title | optional | Memorable, light. |
| Confounding (deeper, free book) | Nick Huntington-Klein, *The Effect* | Chapter 6 - Causal Diagrams | https://theeffectbook.net/ch-CausalDiagrams.html | Free online | HTTP 200 + title | optional | Text-heavy. Only for later causal work. |
| Simpson's paradox (interactive) | Setosa (Victor Powell; the Lehe/Powell explorable) | Simpson's Paradox | https://setosa.io/simpsons/ | Free | HTTP 200 + title; WebFetch (Berkeley admissions, sliders) | **visual / core** | Drag who applies where and watch the aggregate flip. The original vudlab.com host is down. |
| Simpson's paradox (video) | minutephysics | Simpson's Paradox | https://www.youtube.com/watch?v=ebEkn-BiW5k | Free | oEmbed | recommended | Two-minute video version. |

## 2. Statistics of AI evaluations

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| The whole topic in one page | Anthropic (Evan Miller) | A statistical approach to model evaluations (19 Nov 2024) | https://www.anthropic.com/research/statistical-approach-to-model-evals | Free | WebFetch: five recommendations (CLT, cluster SEs, reduce variance within questions, paired differences, power analysis) | **core** | Written for this exact use. Readable by a PM. |
| Same, full paper | arXiv | Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations | https://arxiv.org/abs/2411.00640 | Free | HTTP 200 + title | optional | Formulas, for reference only. |
| CI for a pass rate (Wilson) | Evan Miller | How Not To Sort By Average Rating | https://www.evanmiller.org/how-not-to-sort-by-average-rating.html | Free | HTTP 200 + title; page names the "Wilson score confidence interval for a Bernoulli parameter" | **core** | The classic intuition for why "3/3" isn't better than "95/100". It is a different Evan Miller page from the two on the roadmap. |
| Pass rate as a binomial | 3Blue1Brown | Binomial distributions, Probabilities of probabilities, part 1 | https://www.3blue1brown.com/lessons/binomial-distributions (YouTube: https://www.youtube.com/watch?v=8idr1WZ1A7Q) | Free | HTTP 200 + title; oEmbed | recommended | Exactly the "10 of 10 vs 48 of 50" question, told visually. |
| CI for a proportion (course) | DeepLearning.AI M4ML, Course 3 Week 4 | "Confidence Intervals for Proportion" | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | Uses the normal approximation, not Wilson. |
| Bootstrap for eval metrics | StatQuest + Seeing Theory | (see Bootstrap in section 1) | https://www.youtube.com/watch?v=Xz0x-8-cgaQ | Free | oEmbed | recommended | Same concept, applied to eval scores. |
| Paired comparisons | Anthropic post, Recommendation #4 "Analyze paired differences" | (section of the post above) | https://www.anthropic.com/research/statistical-approach-to-model-evals | Free | WebFetch | **core** | Comparing two models on the same questions; paired testing gives far tighter intervals. |
| Paired comparisons (course) | DeepLearning.AI M4ML, Course 3 Week 4 | "Paired t-Test" | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | The mechanics, if wanted. |
| Clustered standard errors | Anthropic post, Recommendation #2 "Cluster standard errors" | (section of the post above) | https://www.anthropic.com/research/statistical-approach-to-model-evals | Free | WebFetch | optional | Only intuitive source found. Concept to keep: questions that share a passage are not independent, so naive error bars are too narrow. |
| Judge vs human agreement (TPR/TNR) | Hamel Husain | AI Evals: Everything You Need to Know (FAQ: "How do I know if I can trust my automated eval?") | https://hamel.dev/blog/posts/evals-faq/ | Free | WebFetch | core | Practitioner framing: measure TPR and TNR of the judge, with 50+ pass and 50+ fail labels. |

## 3. Experimentation

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| A/B testing basics (course) | Udacity (taught by Google's Diane Tang, Carrie Grimes, Caroline Buckey) | Introduction to A/B Testing | https://www.udacity.com/course/ab-testing--ud257 | Free course, login | HTTP 200 + title; WebFetch says "Free Course", 5 lessons (Overview; Policy and Ethics; Choosing and Characterizing Metrics; Designing an Experiment; Analyzing Results), updated May 2025 | recommended | The most product-oriented free course. Do lessons 1, 3 and 4. |
| A/B testing basics (course lesson) | DeepLearning.AI M4ML, Course 3 Week 4 | "ML Application: A/B Testing" (also "Two sample test for proportions") | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | Short, inside a course he may already be taking. |
| A/B practitioner pitfalls | Lenny's Podcast with Ronny Kohavi | The ultimate guide to A/B testing (27 Jul 2023) | https://www.lennysnewsletter.com/p/the-ultimate-guide-to-ab-testing | Episode free (also on YouTube and podcast apps); the full transcript may need a subscription | HTTP 200 + title; WebFetch (chapters: typical fail rates, SRM, Twyman's law, p-values) | recommended | Kohavi on what goes wrong in practice. Product voice, not maths. |
| Sample size and MDE | StatQuest | Power Analysis, Clearly Explained!!! | https://www.youtube.com/watch?v=VX_M3tIyiYk | Free | oEmbed | core | Concept behind Evan Miller's calculator (already on the roadmap). |
| Peeking / sequential testing | Evan Miller | Simple Sequential A/B Testing | https://www.evanmiller.org/sequential-ab-testing.html | Free | HTTP 200 + title; page discusses the "peeking" problem | recommended | The fix to "How not to run an A/B test", which is already on the roadmap. |
| Sequential testing (calculator) | Evan Miller | Sequential Sampling Calculator | https://www.evanmiller.org/ab-testing/sequential.html | Free | HTTP 200 + title | optional | Interactive companion. |
| Sequential testing (vendor docs) | Statsig | Frequentist Sequential Testing | https://docs.statsig.com/experiments/advanced-setup/sequential-testing | Free | HTTP 200 + title | optional | How a real platform exposes it. |

## 4. Maths for ML (just in time)

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Vectors | 3Blue1Brown | Vectors, Chapter 1, Essence of linear algebra | https://www.3blue1brown.com/lessons/vectors (YouTube: https://www.youtube.com/watch?v=fNk_zzaMoSs) | Free | HTTP 200 + title; oEmbed | core | Embeddings are vectors. |
| Dot product | 3Blue1Brown | Dot products and duality, Chapter 9 | https://www.3blue1brown.com/lessons/dot-products (YouTube: https://www.youtube.com/watch?v=LyGKycYT2v0) | Free | HTTP 200 + title; oEmbed | recommended | Watch the first half; the "duality" part is optional. |
| Dot product (course) | DeepLearning.AI M4ML, Course 1 Week 3 | "The dot product", "Geometric Dot Product" | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | Shorter and more direct than 3B1B Ch. 9. |
| Cosine similarity | StatQuest | Cosine Similarity, Clearly Explained!!! | https://www.youtube.com/watch?v=e9U0QAFbfLI | Free | oEmbed | **core** | The exact metric behind vector search. |
| Matrix multiplication as transformation | 3Blue1Brown | Linear transformations and matrices, Chapter 3 | https://www.3blue1brown.com/lessons/linear-transformations (YouTube: https://www.youtube.com/watch?v=kYB8IZa5AuE) | Free | HTTP 200 + title; oEmbed | optional | Nice, but a PM rarely needs it. |
| Matrix multiplication | 3Blue1Brown | Matrix multiplication as composition, Chapter 4 | https://www.3blue1brown.com/lessons/matrix-multiplication (YouTube: https://www.youtube.com/watch?v=XkY2DOUCWMU) | Free | HTTP 200 + title; oEmbed | optional | Same. |
| Matrix algebra for NNs | StatQuest | Essential Matrix Algebra for Neural Networks, Clearly Explained!!! | https://www.youtube.com/watch?v=ZTt9gsGcdDo | Free | oEmbed | optional | Bridges to transformer diagrams. |
| Derivative intuition | 3Blue1Brown | The paradox of the derivative, Chapter 2, Essence of calculus | https://www.3blue1brown.com/lessons/derivatives (YouTube: https://www.youtube.com/watch?v=9vKqVkMQHKk) | Free | HTTP 200 + title; oEmbed | optional | "Slope" is all he needs. |
| Gradient descent | StatQuest | Gradient Descent, Step-by-Step | https://www.youtube.com/watch?v=sDv4f4s2SB8 | Free | oEmbed | recommended | Concrete, small example. |
| Gradient descent (course) | DeepLearning.AI M4ML, Course 2 Week 2 | "Gradients and Gradient Descent" (Lesson 2 - Gradient Descent) | https://learn.deeplearning.ai/specializations/mathematics-for-machine-learning-and-data-science | Free audit, login | Outline | optional | Course route. |
| Gradient descent (interactive) | Google ML Crash Course | Linear regression: Gradient descent | https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent | Free | HTTP 200 + title | visual | Has in-page interactive exercises. |
| Chain rule | StatQuest | The Chain Rule, Clearly Explained!!! | https://www.youtube.com/watch?v=wl1myxrtQHQ | Free | oEmbed | drop | Not needed for a PM. |

## 5. Classical ML

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Confusion matrix | StatQuest | Machine Learning Fundamentals: The Confusion Matrix | https://www.youtube.com/watch?v=Kdsp6soqA7o | Free | oEmbed | **core** | The base of every classifier and judge metric. |
| Confusion matrix + threshold (interactive) | Google ML Crash Course | Thresholds and the confusion matrix | https://developers.google.com/machine-learning/crash-course/classification/thresholding | Free | HTTP 200 + title | visual | Move a threshold and watch the counts change. |
| Sensitivity/specificity (= recall/TNR) | StatQuest | Machine Learning Fundamentals: Sensitivity and Specificity | https://www.youtube.com/watch?v=vP06aMoz4v8 | Free | oEmbed | core | Same as the TPR/TNR language in Hamel's judge guidance. |
| Precision/recall (course) | DeepLearning.AI ML Specialization, Course 2 Week 3 | "Error metrics for skewed datasets", "Trading off precision and recall" | https://learn.deeplearning.ai/specializations/machine-learning | Free audit, login | Outline | recommended | Andrew Ng on imbalanced classes. |
| ROC and AUC | StatQuest | ROC and AUC, Clearly Explained! | https://www.youtube.com/watch?v=4jRBRDbJemM | Free | oEmbed | recommended | So he can read a vendor's AUC claim. |
| ROC and AUC (interactive) | MLU-Explain | ROC & AUC | https://mlu-explain.github.io/roc-auc/ | Free | HTTP 200 + title | visual | The best interactive for this. |
| ROC and AUC (interactive alt) | Google ML Crash Course | Classification: ROC and AUC | https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc | Free | HTTP 200 + title | optional | Alternative. |
| Logistic regression | StatQuest | StatQuest: Logistic Regression | https://www.youtube.com/watch?v=yIYKR4sgzI8 | Free | oEmbed | recommended | A score turned into a probability, then a threshold. |
| Logistic regression (interactive) | MLU-Explain | Logistic Regression | https://mlu-explain.github.io/logistic-regression/ | Free | HTTP 200 + title | visual | Scrollytelling. |
| Logistic regression (course) | DeepLearning.AI ML Specialization, Course 1 Week 3 | "Classification with logistic regression", "Decision boundary" | https://learn.deeplearning.ai/specializations/machine-learning | Free audit, login | Outline | optional | Course route. |
| Decision trees | StatQuest | Decision and Classification Trees, Clearly Explained!!! | https://www.youtube.com/watch?v=_L39rN6gz7Y | Free | oEmbed | recommended | An interpretable model. |
| Decision trees (interactive) | MLU-Explain | Decision Trees | https://mlu-explain.github.io/decision-tree/ | Free | HTTP 200 + title | visual | |
| Random forest | StatQuest | StatQuest: Random Forests Part 1 - Building, Using and Evaluating | https://www.youtube.com/watch?v=J4Wdy0Wc_xQ | Free | oEmbed | optional | The idea of "many trees vote" is enough. |
| Random forest (interactive) | MLU-Explain | Random Forest | https://mlu-explain.github.io/random-forest/ | Free | HTTP 200 + title | visual | |
| Gradient boosting | StatQuest | Gradient Boost Part 1 (of 4): Regression Main Ideas | https://www.youtube.com/watch?v=3CC4N4z3GJc | Free | oEmbed | optional | Part 1 only. Skip parts 2 to 4. |
| Trees/ensembles (course) | DeepLearning.AI ML Specialization, Course 2 Week 4 | "Decision tree model", "Tree ensembles", "Random forest algorithm", "XGBoost", "When to use decision trees" | https://learn.deeplearning.ai/specializations/machine-learning | Free audit, login | Outline | optional | Course route. |
| Cross-validation | StatQuest | Machine Learning Fundamentals: Cross Validation | https://www.youtube.com/watch?v=fSytzGwwBVw | Free | oEmbed | recommended | |
| Cross-validation (interactive) | MLU-Explain | Cross-Validation | https://mlu-explain.github.io/cross-validation/ | Free | HTTP 200 + title | visual | |
| Bias-variance | StatQuest | Machine Learning Fundamentals: Bias and Variance | https://www.youtube.com/watch?v=EuBBz3bI-aA | Free | oEmbed | recommended | Video companion to the MLU page already on the roadmap. |
| Overfitting (course) | DeepLearning.AI ML Specialization, Course 1 Week 3 | "The problem of overfitting", "Addressing overfitting" | https://learn.deeplearning.ai/specializations/machine-learning | Free audit, login | Outline | core | Also applies to prompt or judge tuning on a dev set (Hamel FAQ). |
| Double descent | MLU-Explain | Double Descent (and Double Descent 2) | https://mlu-explain.github.io/double-descent/ ; https://mlu-explain.github.io/double-descent2/ | Free | HTTP 200 + title | drop / optional | Research curiosity. No PM decision depends on it. |
| PCA (bonus) | Setosa Explained Visually | Principal Component Analysis explained visually | https://setosa.io/ev/principal-component-analysis/ | Free | HTTP 200 + title | optional | Only if he projects embeddings into 2D. |

## 6. Deep learning (intuition only)

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Neural networks | 3Blue1Brown | But what is a neural network? Deep learning chapter 1 | https://www.3blue1brown.com/lessons/neural-networks (YouTube: https://www.youtube.com/watch?v=aircAruvnKk) | Free | HTTP 200 + title; oEmbed | core | |
| Neural networks | StatQuest | The Essential Main Ideas of Neural Networks | https://www.youtube.com/watch?v=CqOfi41LfDw | Free | oEmbed | recommended (alt) | The StatQuest title is now this, not "Neural Networks Pt. 1: Inside the Black Box". |
| Gradient descent in NNs | 3Blue1Brown | Gradient descent, how neural networks learn, Deep Learning Chapter 2 | https://www.3blue1brown.com/lessons/gradient-descent (YouTube: https://www.youtube.com/watch?v=IHZwWFHWa-w) | Free | HTTP 200 + title; oEmbed | core | "Learning" means rolling downhill on the loss. |
| Backpropagation | 3Blue1Brown | Backpropagation, intuitively, Deep Learning Chapter 3 | https://www.3blue1brown.com/lessons/backpropagation (YouTube: https://www.youtube.com/watch?v=Ilg3gGewQ5U) | Free | HTTP 200 + title; oEmbed | optional | The intuition chapter only. Skip the calculus chapter (Ch. 4). |
| Backpropagation | StatQuest | Neural Networks Pt. 2: Backpropagation Main Ideas | https://www.youtube.com/watch?v=IN2XmBhILt4 | Free | oEmbed | optional (alt) | |
| Quick LLM overview | 3Blue1Brown | Large Language Models explained briefly | https://www.3blue1brown.com/lessons/mini-llm (YouTube: https://www.youtube.com/watch?v=LPZh9BOjkQs) | Free | HTTP 200 + title; oEmbed | core | An eight-minute frame for everything after it. |

## 7. Transformers and embeddings

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Word embeddings | StatQuest | Word Embedding and Word2Vec, Clearly Explained!!! | https://www.youtube.com/watch?v=viZrOnJclY0 | Free | oEmbed | core | |
| Word embeddings (visual article) | Jay Alammar | The Illustrated Word2vec | https://jalammar.github.io/illustrated-word2vec/ | Free | HTTP 200 + title | visual | A different Alammar page from the NN-basics one already on the roadmap. |
| Embeddings in transformers | 3Blue1Brown | Transformers, the tech behind LLMs, Deep Learning Chapter 5 | https://www.3blue1brown.com/lessons/gpt (YouTube: https://www.youtube.com/watch?v=wjZofJX0v4M) | Free | HTTP 200 + title; oEmbed | core | Covers embeddings, directions-as-meaning **and softmax/temperature**. |
| Softmax | StatQuest | Neural Networks Part 5: ArgMax and SoftMax | https://www.youtube.com/watch?v=KpKog-L9veg | Free | oEmbed | recommended | Scores become probabilities. Temperature intuition follows. |
| Attention | 3Blue1Brown | Attention in transformers, step-by-step, Deep Learning Chapter 6 | https://www.3blue1brown.com/lessons/attention (YouTube: https://www.youtube.com/watch?v=eMlx5fFNoYc) | Free | HTTP 200 + title; oEmbed | core | |
| Attention | StatQuest | Attention for Neural Networks, Clearly Explained!!! | https://www.youtube.com/watch?v=PSs6nxngL6k | Free | oEmbed | optional (alt) | |
| Transformer | StatQuest | Transformer Neural Networks, ChatGPT's foundation, Clearly Explained!!! | https://www.youtube.com/watch?v=zxQyTK8quyY | Free | oEmbed | optional | Then "Decoder-Only Transformers, ChatGPTs specific Transformer, Clearly Explained!!!" (https://www.youtube.com/watch?v=bQ5BoolX9Ag, oEmbed). |
| Transformer (visual article) | Jay Alammar | The Illustrated Transformer | https://jalammar.github.io/illustrated-transformer/ | Free | HTTP 200 + title | optional | The roadmap already has Transformer Explainer and bbycroft; pick one. |
| Facts in MLPs | 3Blue1Brown | How might LLMs store facts, Deep Learning Chapter 7 | https://www.youtube.com/watch?v=9-Jl0dxWQs8 | Free | oEmbed | optional | Interesting, not decision-relevant. |
| Cosine similarity in vector search | StatQuest | Cosine Similarity, Clearly Explained!!! | https://www.youtube.com/watch?v=e9U0QAFbfLI | Free | oEmbed | core | (same as section 4) |
| Vector similarity metrics | Pinecone | Vector Similarity Explained | https://www.pinecone.io/learn/vector-similarity/ | Free | HTTP 200 + title | recommended | Cosine vs dot product vs Euclidean, and when each is used in search. |
| Embeddings (course, short) | DeepLearning.AI short course | Embedding Models: from Architecture to Implementation (lessons: "Introduction to embedding models", "Token vs. sentence embedding", "Training a dual encoder", "Using embeddings in RAG") | https://learn.deeplearning.ai/courses/embedding-models-from-architecture-to-implementation | Free audit (videos), login | HTTP 200 + title; outline; "Access as Audit" seen | optional | Go deeper only if retrieval is his product area. |
| Vector search (course, short) | DeepLearning.AI short course | Vector Databases: from Embeddings to Applications (lessons: "How to Obtain Vector Representations of Data", "Search for Similar Vectors", "Approximate nearest neighbours", "Sparse, Dense, and Hybrid Search") | https://learn.deeplearning.ai/courses/vector-databases-embeddings-applications | Free audit (videos), login | HTTP 200 + title; outline | recommended | Pairs with the HNSW visualization already on the roadmap. |
| Embeddings (course, short) | DeepLearning.AI short course | Understanding and Applying Text Embeddings (Google Cloud) | https://learn.deeplearning.ai/courses/google-cloud-vertex-ai | Free audit (videos), login | HTTP 200 + title; outline | optional | Includes "Visualizing Embeddings". The labs need a GCP setup. |
| How Transformer LLMs Work (specific lessons) | DeepLearning.AI short course (already on the roadmap) | Lessons "Understanding Language Models: (Word) Embeddings", "Tokenizers", "Self-Attention" | https://learn.deeplearning.ai/courses/how-transformer-llms-work | Free audit (videos), login | Outline; "Access as Audit" seen | (roadmap) | Lesson pointers inside the existing item. |
| Embeddings (interactive alt) | Google ML Crash Course | Embeddings | https://developers.google.com/machine-learning/crash-course/embeddings | Free | HTTP 200 + title | optional | |

## 8. Annotation agreement

| Topic | Source | Exact title | URL | Free/login | How verified | Tier | Why |
|---|---|---|---|---|---|---|---|
| Cohen's kappa (video) | numiqo (formerly DATAtab) | Cohen's Kappa (Inter-Rater-Reliability) | https://www.youtube.com/watch?v=z4CiQPV0Mgw | Free | oEmbed; top result in a YouTube search | core | No StatQuest or 3B1B video exists. This is a clean, worked example. |
| Kappa in annotation practice (video) | Label Studio "In the Loop" | In the Loop: Cohen and Fleiss' Kappas | https://labelstud.io/videos/in-the-loop-cohen-and-fleiss-kappas | Free | HTTP 200 + title | recommended | Labelling-tool context, which is closer to his use. |
| Kappa vs F1 for LLM judges | Arize | How to Measure Human-LLM Judge Alignment | https://arize.com/blog/measuring-human-llm-judge-alignment | Free | HTTP 200 + title | recommended | Warns that class imbalance gives low kappa despite high agreement; report raw agreement too. |
| Kappa (reference) | Wikipedia | Cohen's kappa | https://en.wikipedia.org/wiki/Cohen%27s_kappa | Free | HTTP 200 + title | optional | The worked example table is good. |
| Kappa / judge evaluation | Eugene Yan | Product Evals in Three Simple Steps | https://eugeneyan.com/writing/product-evals/ | Free | HTTP 200 + title | recommended | Practitioner: evaluate evaluators on precision, recall and kappa. |
| Kappa visualizer | (none found) | No good interactive kappa visualizer was found. | | | Searched | | Not worth building one; the video plus the table is enough. |

---

## Judgement: essential vs overkill for an AI PM

The practitioner sources point the same way. Anthropic's eval-stats post (CLT, clustered SEs, paired differences, power) is the statistics an AI team actually uses. Hamel Husain's evals FAQ asks only for TPR/TNR of judges, Cohen's kappa for annotators, sample-size rules of thumb and overfitting awareness, and gives PMs no maths role. Kohavi's A/B guidance is about pitfalls: fail rates, SRM, Twyman's law, peeking. None of them ask a PM to compute anything by hand.

**Essential (core):**
- **Base rates / conditional probability.** Judge flags, rare-failure detection and precision all depend on it.
- **Standard error and confidence intervals (incl. Wilson for pass rates).** Every eval score is an estimate; "82% vs 80%" means nothing without error bars.
- **Paired comparisons.** This is how model A vs model B on the same eval set should be compared (Anthropic rec #4).
- **p-values (interpretation only), power, sample size / MDE.** Needed to judge whether a test or eval was big enough to answer the question.
- **Peeking and multiple comparisons / p-hacking.** These are the most common ways PMs fool themselves with dashboards.
- **Effect size vs significance.** A ship decision depends on size, not only on p < 0.05.
- **Correlation vs causation, confounding, Simpson's paradox.** Needed for reading any non-randomised metric, and for segmented eval results.
- **Confusion matrix, precision/recall (TPR/TNR).** Judges, guardrails and classifiers are all reported this way.
- **Cohen's kappa.** Annotation quality gates everything downstream (Hamel FAQ).
- **Overfitting / train-dev-test hygiene.** Applies directly to prompt and judge tuning.
- **Embeddings + cosine similarity.** Needed for any retrieval or RAG product decision.
- **Expected value.** Lets him price error types (false accept vs false reject).

**Recommended (understand at concept level):**
- **Bootstrap:** what agents use for CIs on odd metrics.
- **CLT / sampling distribution:** the "why" behind error bars, one video.
- **Hypothesis-test logic and type I/II errors.**
- **ROC/AUC:** enough to read vendor claims.
- **Logistic regression, decision trees, cross-validation, bias-variance:** enough to judge a classical-ML proposal.
- **Softmax/temperature.**
- **Attention and NN basics at 3B1B depth.**

**Optional or overkill (drop from the core path):**
- **Clustered standard errors:** keep one sentence of intuition from the Anthropic post; skip the maths.
- **Double descent:** drop. It is research, with no PM decision attached.
- **Gradient boosting details and random-forest internals:** optional. "Ensembles of trees, strong on tabular data" is enough.
- **Backpropagation:** optional. "Gradient descent nudges weights downhill" covers it; backprop is the bookkeeping.
- **Chain rule, formal derivatives, Hessians:** drop.
- **Matrix multiplication as transformation:** optional. Nice for reading transformer diagrams, but no decisions depend on it.
- **FDR / Benjamini-Hochberg mechanics:** optional. Knowing that the problem exists is the essential part.
- **Formula-level t-tests, MLE, skewness/kurtosis, PCA:** optional or drop. Large parts of the M4ML course are aimed at data scientists, so point him to specific lessons rather than the whole specialization.

## Could not verify / caveats

- **FiveThirtyEight "Hack Your Way To Scientific Glory"**: the live URL now redirects to ABC News. A Wayback snapshot exists, but I did not check that the interactive still works there.
- **Lewis Lehe's vudlab.com/simpsons**: the host is down. The setosa.io/simpsons page is the working equivalent.
- **Lenny/Kohavi episode**: the page and chapters load, but the full written transcript may be subscriber-only. The audio and video are free.
- **exp-platform.com (Kohavi's papers)**: the site returned a bot-verification page, so the content was not checked. Not included.
- **DeepLearning.AI pricing**: the free audit (videos) was confirmed through the "Access as Audit" button and DLAI's "course videos remain free" statement. The exact Pro price was not confirmed on an official page.
- **R Psychologist**: the old /d3/ci and /d3/nhst URLs return 404. Use the current roadmap URLs.
