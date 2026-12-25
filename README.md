# Digital-Forensics

A searchable reference to forensic artifacts on current and retired operating systems. For each artifact it lists what it shows, where it is stored, the programs that read it, and commands to collect and parse it.

It covers Windows, macOS, Linux, Unix and BSD, ChromeOS, VMware ESXi, network devices, iOS, Android, HarmonyOS, watches, TVs, vehicles, consoles, older phones, DOS and Windows 1 to Me, classic Mac OS, and other older systems such as OS/2, NetWare, OpenVMS and Amiga. Entries for any system cover browsers, memory, email, cloud audit logs, AI assistants and firmware.

## View the site

The live site is at https://redrabbitdevs.github.io/Digital-Forensics/.

To run it on your own machine, install Node.js 22.23.4 or later, then:

```bash
npm ci
npm run build
npm run preview
```

`npm ci` needs the internet once. After that the site works offline, and its pages make no outside requests.

## Publish it

`.github/workflows/pages.yml` builds the site and publishes it on each push to `main`. In **Settings**, **Pages**, set **Source** to **GitHub Actions**.

## Edit the content

Each artifact is one MDX file, in `src/content/artifacts/<system>/<name>.mdx`:

````mdx
---
title: "Prefetch"
system: windows
category: "Program execution"
order: 1
versions: "XP to 11"
shows: "What the artifact tells you."
tools:
  - "PECmd"
questions:
  - ran
---

## Where it is

- `C:\Windows\Prefetch\*.pf`

## Commands

<Command label="Parse">

```powershell
PECmd.exe -d D:\case\prefetch --csv D:\case\out
```

</Command>

## Caution

What to check before you rely on it.
````

- If there is no command-line method, write a sentence that says so under **Commands**.
- In ordinary text, put a backslash before `{`, `<` and `*`. Text inside backticks and code blocks needs no change.
- Tools must be listed in `src/data/tools.json` and systems in `src/data/systems.json`.
- Each question on the Investigate page is one MDX file in `src/content/questions/`. It lists the artifacts to start with on each system, and the rows of its comparison table.

- A note such as `(XP)`, `(Vista and later)` or `(2000 and XP; NTFS volumes)` after a Windows or DOS location sets which versions it is shown for. Put the version first. If `versions` names a program instead of a system, add `runsOn: "XP to 11"`. The build stops if a version has no location, or if a Vista folder is listed for XP or earlier.
- Notes on new system releases and site updates go in `src/pages/changes.mdx`. The build stops if a note names an artifact that does not exist.

The build stops, and names the file, if something is missing or not listed.

## Accuracy

`tools/crosscheck.py` compares the built content with the source code of ForensicArtifacts, Plaso, Dissect, MVT and Volatility 3. It finds commands that do not exist, and records which artifacts share a file or key name with those projects. A match does not prove an entry is right for every version. Confirm paths and commands on a test system before relying on them in a case.

Use these commands only on systems you own or have legal authority to examine.
