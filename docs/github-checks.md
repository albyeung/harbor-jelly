# Making GitHub insist on the checks

For whoever has admin rights on the repository (Jason). It takes five minutes and changes no code. Nobody else can do it, and nothing has been switched on so far.

What it does: `main` takes no commit that `npm run check:full` has not passed on GitHub's machines.

## Switch it on

1. On GitHub, open the repository, then **Settings**, **Rules**, **Rulesets**, **New ruleset**, **New branch ruleset**.
2. **Ruleset name:** `main is checked`. **Enforcement status:** Active. Leave the **Bypass list** empty, or add yourself for emergencies.
3. **Target branches:** Add target, **Include default branch**.
4. Under **Branch rules** tick:
   - **Restrict deletions** and **Block force pushes** (ticked already).
   - **Require status checks to pass.** Under it, **Add checks**, type `check`, and pick the one called `check` from **GitHub Actions**. It is only on offer
     if it has run in the last week: push any branch if it is missing.
   - Leave **Require branches to be up to date before merging** off to begin with. On, it means a second run whenever `main` has moved on.
   - Leave **Require a pull request before merging** off, unless you want one for every change. The check works without.
5. **Create.**

Do not add `deep check`: it runs once a week and when asked, so a commit would wait for it for ever.

## What changes for whoever pushes

Every push to any branch is checked, in some five minutes. `main` then takes the very commit that has passed:

    git push upstream my-branch          # and wait for the green tick: gh run watch
    git checkout main && git merge --ff-only my-branch && git push upstream main

A commit that GitHub has not seen pass is refused, so merging in a way that makes a new commit (`git merge` without `--ff-only` when `main` has moved on) needs that
commit pushed to a branch first. Pull requests merged on the website work as ever.

## If it is ever in the way

Rulesets, `main is checked`, **Enforcement status: Disabled**. Better to mend the check: a failure says which test and how to play it again (`docs/verification.md`).

## The weekly deep check

**Actions**, **deep check**, **Run workflow** starts one by hand. GitHub switches off weekly runs in a public repository after 60 days with no commits; the same page
switches them on again. Who last touched the schedule gets the mail when one fails.
