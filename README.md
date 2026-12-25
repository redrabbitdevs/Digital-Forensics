# Digital-Forensics

A searchable reference to forensic artifacts on current and retired operating systems. For each artifact it lists what it shows, where it is stored, the programs that read it, and commands to collect and parse it.

It covers Windows, macOS, Linux, Unix and BSD, ChromeOS, VMware ESXi, network devices, iOS, Android, HarmonyOS, watches, TVs, vehicles, consoles, older phones, DOS and Windows 1 to Me, classic Mac OS, and other older systems such as OS/2, NetWare, OpenVMS and Amiga. Entries for any system cover browsers, memory, email, cloud audit logs, AI assistants and firmware.

## View the site

The site is in `docs/`. It has no dependencies and makes no outside requests, so you can open `docs/index.html` in a browser on an offline machine.

To publish it with GitHub Pages:

1. Open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the `main` branch and the `/docs` folder, then **Save**.

GitHub Pages on a private repository needs a paid plan. A published site can normally be read by anyone, even when the repository is private.

## Edit the content

The content is plain text in `data/`, with one file for each system:

```text
## Category
### Artifact name
v: versions
e: what it shows
l: location (one line each)
t: Program, Program
c: Label | command (one line each)
g: used when there is no command-line method
n: caution
```

Programs must also be listed in `data/tools.txt`. Then rebuild:

```bash
python3 tools/build.py
```

The build stops if an artifact has no location or program, or has neither a command nor a `g:` line.

## Accuracy

`tools/crosscheck.py` compares the data with the source code of ForensicArtifacts, Plaso, Dissect, MVT and Volatility 3. It finds commands that do not exist, and records which artifacts share a file or key name with those projects. A match does not prove an entry is right for every version. Confirm paths and commands on a test system before relying on them in a case.

Use these commands only on systems you own or have legal authority to examine.
