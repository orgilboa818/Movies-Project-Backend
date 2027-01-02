# Assignment 2 — Review Analysis Using an LLM

**Submission in pairs is mandatory!**

Extend the Movie Reviews system from Assignment 1 with automatic review analysis. Implement the analysis in three different ways, measure their performance, and decide which approach is most appropriate for the system.

## What the System Will Do

When a review is saved or updated, the system will analyze its text and store:

- **Aspects:** What the reviewer thought of the acting, plot, directing, cinematography, and music. For each aspect, classify the sentiment as positive, negative, mixed, or not mentioned, and include a quote from the review that supports the classification.
- **Spoiler:** Whether the review reveals a significant plot detail, with a one-sentence explanation.
- **Mismatch:** Whether the numerical rating contradicts the text, for example, a rating of 5 for a review consisting entirely of complaints.

When displaying movie details, show an aggregate summary of the aspects across all reviews, for example, "Acting: 14 positive, 3 negative." A review must still be saved if the model is unavailable or returns an invalid response.

## Architectures to Compare

Implement the four versions behind the same interface, so switching between them requires only a configuration change.

| Version | How It Works |
| --- | --- |
| A. No LLM | Rules and keywords in code. This is the baseline for comparison. |
| B. Single call, basic prompt | One call to the model that returns all fields according to a schema, without examples. |
| C. Single call, improved prompt | The same call, with added examples (few-shot) or explicit analysis steps (explicit steps). |

Use the tools learned in class to verify that your system is correct and works as expected.

## Comparison Report (Up to 3 Pages)

1. **Results:** One table containing all versions and all metrics.
2. **Failure Analysis:** Reviews for which the versions differed from one another, and what caused those differences.
3. **Decision:** Which version you would deploy to production, and under what conditions you would choose a different one.

## Technology and Engineering Requirements

- Continue the project from Assignment 1, using the same technologies and separation of responsibilities.
- Use a local model through Ollama, behind a replaceable LLM client.
- Use structured output according to a schema, and validate the response in code using Zod.
- Unit, integration, and API tests that run without a real model (mocks).
- Evaluation (eval) tests.

## Submission

1. Submit in pairs.
2. Only one member of each pair should submit.
3. Submit a file containing:
   1. Student names and ID numbers.
   2. A link to a public GitHub repository.
   3. A link to the comparison report within the repository.
   4. A link to a video demonstrating the system, the execution of the tests, and the execution of the evaluation.

**Note:** Here, too, some details have intentionally been left open. For example, the assignment does not specify how to perform the analysis, whether it runs while saving a review or in the background, what happens to the analysis when a review is edited, which fields are better calculated in code rather than by the model, what is displayed to the user when no analysis is available, the size of the dataset, and so on. You must make these decisions and justify them.
