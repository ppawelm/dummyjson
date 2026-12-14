---
name: adr
description: Create or update an Architecture Decision Record in the .ADL decision log. Use when the user wants to make, document, compare options for, or change an architecture or technology decision in this repo, such as choosing a tool, framework, or structure.
argument-hint: <topic>
---

# Architecture Decision Record

Topic: $ARGUMENTS

Decision records for this repo live in `.ADL/`. The conventions are in `.ADL/README.md`, and the format is in
`.ADL/template.md`. Read both before starting.

## Create a record

1. **Set it up.** Take the next number from the index in `.ADL/README.md`, and create `.ADL/NNNNN-title-with-dashes.md`
   from the template. Numbers have five digits and are never reused. If no topic was given, ask for one.
2. **Gather requirements.** Take them from the conversation and the repo, and mark any you inferred. Put anything
   unknown that could change the outcome under `Open Questions`.
3. **Research the options.** Include the realistic alternatives, including doing nothing or the simplest option.
    - Do this even when the user has already proposed a solution. Research the proposal like any other option, look for
      alternatives to it, and list them under `Considered Options`. If one of them looks better, say so in the
      `Recommendation`. The user still decides.
    - Use primary sources: official docs, release notes, and registry data such as `npm view`.
    - Check current versions and compatibility. Don't rely on memory, because tooling changes quickly.
    - Record versions and dates next to the facts they support.
    - List only sources you actually read, under `More Information`.
    - State plainly what you couldn't verify, and don't fill gaps with assumptions.
4. **Write it up.** Set the status to `proposed`, give a recommendation with reasons, leave `Decision Outcome` pending,
   and add the record to the index.
5. **Ask.** Ask for answers to the open questions and then the decision. Offer the considered options, and put your
   recommendation first. Never make the decision yourself.
6. **Record the decision.** Update `Open Questions` with the answers, then fill in `Decision Outcome` with the user's
   choice and reasons, even if it differs from your recommendation. Update `Consequences` and `Confirmation` for that
   choice. The status stays `proposed`.
7. **Ask to accept.** Ask the user to read the whole record, then ask whether it should be `accepted`. Answering the
   open questions or choosing an option doesn't count as accepting it. Only after the user explicitly says yes, set the
   status to `accepted` with today's date and update the index. If the user asks for changes, make them and ask again.

## Change a decision

Don't rewrite an accepted record. Create a new one using the steps above, then set the old record's status to
`superseded by ADR-NNNNN`, link the two records under `More Information`, and update both index rows. Only correct an
accepted record directly for typos, broken links, or clearly marked notes.

If the user says a record should be turned down, set it to `rejected`, note why, and update the index.

## Stay in scope

Only create or edit files in `.ADL/`. Don't implement the decision, install anything, or commit unless the user asks.
