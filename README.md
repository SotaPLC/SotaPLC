# Sota SK

English · [Українська](README.uk.md)

Build ESP32 projects from blocks. Connect blocks with wires in a browser: the change works at once, nothing to compile.

- **The editor lives on the board.** Open it in a browser. Nothing to install.
- **A control page from the start.** A switch and a slider for the blinking — from any phone.
- **It blinks right after install.** The first circuit is already inside.
- **Components come from this repository.** Pick a component in the editor: your browser downloads it and puts it on the board.

> **Beta version.** The firmware is in active development and will change often.

## Safety and liability

Sota SK is provided as is, without warranty of any kind (see sections 15 and 16 of the license). It is not a certified safety
controller and is not designed for uses that need fail-safe operation, such as medical or life-support equipment, aircraft, or
protection of people from machinery.

Circuits can be changed while the device is running, and an output can switch at any moment: after a restart, an update, a loss of
network, or a mistake in a circuit. If an output controls mains voltage, heaters, motors, pumps, valves or other powerful equipment,
you must add independent protection that does not depend on this software — fuses, thermal cut-offs, limit switches, an emergency
stop — and have the wiring done by a qualified person in line with your local electrical rules. Test every circuit with the load
disconnected first.

Never connect the board to a computer by USB while it is wired to mains-powered equipment. Disconnect the mains side first:
otherwise you risk electric shock and damage to the computer.

Do not use Sota SK where a failure can endanger life or health.

Components, circuits and advice shared by other people are theirs, not ours. Check them before you rely on them.

To the fullest extent permitted by law, you decide how to use Sota SK, and you alone are responsible for any damage to equipment,
property or people that results from installing or using it.

## Install

| Image | Board |
|---|---|
| `image/sota-sk-nodemcu32s-0.79.2.bin` | NodeMCU ESP-32S: ESP-WROOM-32 module, 4 MB of flash memory, USB Type-C |
| `image/sota-sk-wroom32-0.79.2.bin` | another board with an ESP32-WROOM-32 module and at least 4 MB of flash memory |

ESP32-S3, ESP32-C3 and WROVER modules are not supported yet.

You need a USB cable that carries data and [esptool](https://docs.espressif.com/projects/esptool/) version 5 or later
(`pip install esptool`).

First check that the image arrived intact. Run this in the folder of this repository; no message means that the files are fine:

```
sha256sum -c --quiet --ignore-missing SHA256SUMS
```

On macOS the command is `shasum -a 256 -c SHA256SUMS`. On Windows `certutil -hashfile <image> SHA256` prints the sum: compare it with
the line of your image in `SHA256SUMS`.

Then write the image. The command replaces everything on the board; put the name of your image in it:

```
esptool --port <port> write-flash 0x0 image/sota-sk-nodemcu32s-0.79.2.bin
```

After the restart the blue LED of the NodeMCU ESP-32S blinks. The second image cannot know what is wired to your board, so it drives no
pin until you choose one in the editor.

The board opens its own Wi-Fi network: the name is `sota-` and six more characters, there is no password. Join it, open
http://192.168.4.1, connect the board to your network and create the administrator: nobody else has a password to your board.

Once the board is in your network, the page shows its new address as a link. Save it: the board now lives at that address, and its own
network closes two minutes later. If the address gets lost or changes, look in the device list of your router: the board is there as
`ESP-` and six more characters.

## Components

| Component | What it is |
|---|---|
| [adc](data/0V2AS5DEAN/) | Analog input |
| [pwm](data/0V2AS66MFC/) | PWM output: brightness, speed, level |
| [pid](data/0V2AS6JMEA/) | PID controller |
| [schedule](data/0V9ZEGHK1Z/) | Schedule: actions by time of day |
| [ds18b20](data/0WMR7NZKNK/) | DS18B20 temperature sensor, several on one wire |
| [pulse](data/0WX5023RQK/) | Pulse input: frequency and duty cycle |
| [apepump](data/0X1JMD0CJX/) | Termojet APE heating pump: speed and status |
| [mq135gas](data/0X1JMDRJ5X/) | MQ-135 gas sensor |

Built into the firmware: [LED or relay](data/0V2AS69J7T/), [button](data/0V2AS5HF1K/), [timer](data/0V2AS6NTKT/), [pin](data/0V2AS56ZSY/),
[memory cell](data/0V2AS61F26/), [run-hours counter](data/0VCDQ0DGMY/), [service mode](data/0VAXXZ9YZ9/).

The components in the table are here ready-made: `<component>.esp32.plug` is the file that goes to the board. The C source of each component is in the
same folder; mq135gas has no code of its own, it is adc with other settings. The tool that turns the source into this file is not published
yet, so `build.py` takes the ready files as they are.

## What is in this repository

| Folder | What it is |
|---|---|
| `data/` | the firmware: core, ESP32 port, boards, components |
| `web/` | pages, editor and widgets that the board serves |
| `groups/` | the first circuit, the pages and the settings of a new board |
| `image/` | the ready images |
| `release/` | the same version for boards that update over the network |
| `build.py` | builds the same images and `release/` from these files; the components are taken ready-made |

## Build it yourself

What you need, on Linux:

| What | Why | Our images were built with |
|---|---|---|
| ESP-IDF, exactly this commit | compiles the firmware | `97d95853572ab74f4769597496af9d5fe8b6bdea` (v6.1-dev) |
| Python 3 and bash | run `build.py` and ESP-IDF | Python 3.12 |
| a C compiler, as the command `cc` | builds the small tool that writes the file system | GCC 13 |
| pigz | compresses the pages; without it the image still builds, but is not the same file | pigz 2.8 |
| Node.js with npm, and esbuild | shorten the code of the pages | Node.js 20, esbuild 0.28.1 |

Install ESP-IDF. The system packages it needs are listed in [its guide](https://docs.espressif.com/projects/esp-idf/).

```
git clone https://github.com/espressif/esp-idf.git ~/esp/esp-idf
cd ~/esp/esp-idf
git checkout 97d95853572ab74f4769597496af9d5fe8b6bdea
git submodule update --init --recursive
./install.sh esp32
```

`build.py` looks for ESP-IDF in `~/esp/esp-idf`. If yours is in another folder, name it: `export IDF_PATH=<folder>`.

Then, in the folder of this repository:

```
npm install esbuild@0.28.1
python3 build.py
```

This builds both boards into `out/`; `--board nodemcu32s` builds one of them. At the end `build.py` prints the SHA-256 of each image: with
the versions from the table it is the same as in `SHA256SUMS`.

## License

Sota SK is an open core under the [GNU Affero General Public License v3.0](LICENSE).

- Use it and install it on your own hardware free of charge, for your business too.
- The circuits you build are yours.
- If you change Sota SK and give the changed version to others, or let them use it over a network, share its source code under the
  same license.

Components, applications and solutions installed from the store may have their own terms set by their authors.

The name Sota SK and its logo are not covered by the code license.

Changes to the core from others are not accepted yet: the terms for them are not ready. Bug reports and ideas are welcome at
hello@sotask.life.

Code by others and its licenses: [THIRD-PARTY.md](THIRD-PARTY.md).

Copyright © 2027 Sota SK · hello@sotask.life
