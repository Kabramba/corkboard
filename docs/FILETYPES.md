# File types

<!-- Written by scripts/filetypes.mjs from src/filetypes.mjs. Change it there, then run: node scripts/filetypes.mjs -->

What Corkboard knows about files: **362 endings and 22 whole names, with 190 icons** and one more for everything unknown. Every file is one of ten types, and its type decides what its icon lies on and what a right-click offers.

| Type | What belongs to it | Endings |
|---|---|---|
| [Source code](#source-code) | Source code: written by hand for a machine to read. Scripts and notebooks too | 103 |
| [Text](#text) | Text to read: notes, logs, letters, references | 12 |
| [Images](#images) | A finished picture | 19 |
| [Page-renders](#page-renders) | Rendered as pages: PDF, documents, slides, books | 22 |
| [Creative](#creative) | Made in a design or media program: artwork, diagrams, plots, 3D parts, circuits, film and sound | 61 |
| [Block](#block) | A piece that goes into something else: parts, fonts, packed archives, shortcuts, and the settings of a program | 44 |
| [Data](#data) | Data: tables, databases, measurements, models | 60 |
| [Diagram](#diagram) | Excalidraw drawings, and nothing else | 3 |
| [Binaries](#binaries) | Compiled code, programs, installers, disk images | 38 |
| [Unknown](#unknown) | Everything else |  |

In the tables below, *Colours* is the language a code reel is coloured in. Only files that have one can become a reel. *Can also be* is what else the ending is used for: Corkboard goes by the name alone, and takes what is likelier in development and research.

The icons are the well-known ones, redrawn by hand. Names and marks of programs belong to their owners; they are here to say what a file is, and nothing more.

## Source code

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.c` | C source | Code | c | C | c |  |
| `.h` | C header | Code | header | H | c |  |
| `.cpp` | C++ source | Code | cpp | C++ | cpp |  |
| `.cc` | C++ source | Code | cpp | C++ | cpp |  |
| `.cxx` | C++ source | Code | cpp | C++ | cpp |  |
| `.hpp` | C++ header | Code | header | H++ | cpp |  |
| `.hh` | C++ header | Code | header | H++ | cpp |  |
| `.ino` | Arduino sketch | Code | arduino | INO | cpp |  |
| `.cu` | CUDA source | Code | cuda | CUDA | cpp |  |
| `.cl` | OpenCL kernel | Code | shader | CL | c | Common Lisp source |
| `.cs` | C# source | Code | csharp | C# | csharp |  |
| `.vb` | Visual Basic source | Code | visual-basic | VB | vbnet |  |
| `.java` | Java source | Code | java | JAVA | java |  |
| `.kt` | Kotlin source | Code | kotlin | KT | kotlin |  |
| `.scala` | Scala source | Code | scala | SCAL | scala |  |
| `.gradle` | Gradle build script | Code | gradle | GRAD | gradle |  |
| `.clj` | Clojure source | Code | lisp | CLJ | clojure |  |
| `.swift` | Swift source | Code | swift | SWFT | swift |  |
| `.go` | Go source | Code | go | GO | go |  |
| `.rs` | Rust source | Code | rust | RS | rust |  |
| `.zig` | Zig source | Code | zig | ZIG |  |  |
| `.py` | Python script | Code | python | PY | python |  |
| `.pyw` | Python script without a console | Code | python | PY | python |  |
| `.pyx` | Cython source | Code | python | PYX | python |  |
| `.js` | JavaScript | Code | javascript | JS | javascript |  |
| `.mjs` | JavaScript module | Code | javascript | JS | javascript |  |
| `.cjs` | JavaScript module, CommonJS | Code | javascript | JS | javascript |  |
| `.jsx` | JavaScript with React markup | Code | react | JSX | javascript |  |
| `.ts` | TypeScript | Code | typescript | TS | typescript | MPEG transport stream, a video |
| `.tsx` | TypeScript with React markup | Code | react | TSX | typescript |  |
| `.vue` | Vue component | Code | vue | VUE | xml |  |
| `.css` | Style sheet | Code | css | CSS | css |  |
| `.scss` | Sass style sheet | Code | sass | SCSS | scss |  |
| `.proto` | Protocol Buffers definition | Code | protobuf | PROT | protobuf |  |
| `.rb` | Ruby script | Code | ruby | RB | ruby |  |
| `.php` | PHP script | Code | php | PHP | php |  |
| `.pl` | Perl script | Code | perl | PL | perl | Prolog source |
| `.lua` | Lua script | Code | lua | LUA | lua |  |
| `.r` | R script | Code | r | R | r |  |
| `.jl` | Julia source | Code | julia | JL | julia |  |
| `.stan` | Stan model | Code | stan | STAN | stan |  |
| `.wl` | Wolfram Language source | Code | wolfram | WL | plaintext |  |
| `.nb` | Mathematica notebook | Code | wolfram | NB |  |  |
| `.hs` | Haskell source | Code | haskell | HS | haskell |  |
| `.ml` | OCaml source | Code | ocaml | ML | ocaml | Standard ML source |
| `.ex` | Elixir source | Code | elixir | EX | elixir |  |
| `.exs` | Elixir script | Code | elixir | EXS | elixir |  |
| `.lisp` | Lisp source | Code | lisp | LISP | lisp |  |
| `.lean` | Lean proof | Code | lean | LEAN | plaintext |  |
| `.dart` | Dart source | Code | dart | DART | dart |  |
| `.f90` | Fortran source | Code | fortran | F90 | fortran |  |
| `.f` | Fortran source, fixed form | Code | fortran | F | fortran |  |
| `.for` | Fortran source, fixed form | Code | fortran | F | fortran |  |
| `.sol` | Solidity smart contract | Code | solidity | SOL | javascript |  |
| `.asm` | Assembly source | Code | assembly | ASM | x86asm |  |
| `.s` | Assembly source | Code | assembly | ASM | x86asm |  |
| `.ll` | LLVM intermediate code | Code | llvm | LL | llvm |  |
| `.v` | Verilog source | Code | verilog | V | verilog | Coq proof, or V source |
| `.vh` | Verilog header | Code | verilog | VH | verilog |  |
| `.sv` | SystemVerilog source | Code | verilog | SV | verilog |  |
| `.svh` | SystemVerilog header | Code | verilog | SVH | verilog |  |
| `.vhd` | VHDL source | Code | vhdl | VHDL | vhdl | Virtual hard disk |
| `.vhdl` | VHDL source | Code | vhdl | VHDL | vhdl |  |
| `.tcl` | Tcl script | Code | tcl | TCL | tcl |  |
| `.xdc` | Xilinx design constraints | Code | tcl | XDC | tcl |  |
| `.sdc` | Synopsys timing constraints | Code | tcl | SDC | tcl |  |
| `.sql` | SQL query | Code | sql | SQL | sql |  |
| `.sh` | Shell script | Code | shell | SH | bash |  |
| `.bash` | Bash script | Code | shell | SH | bash |  |
| `.zsh` | Z shell script | Code | shell | SH | bash |  |
| `.fish` | Fish shell script | Code | shell | SH | bash |  |
| `.bat` | Windows batch file | Code | batch | BAT | dos |  |
| `.cmd` | Windows command file | Code | batch | CMD | dos |  |
| `.ps1` | PowerShell script | Code | powershell | PS1 | powershell |  |
| `.vbs` | VBScript | Code | visual-basic | VBS | vbscript |  |
| `.cmake` | CMake script | Code | cmake | CMAK | cmake |  |
| `.tf` | Terraform configuration | Code | terraform | TF | plaintext |  |
| `.ld` | Linker script | Code | linker | LD |  |  |
| `.inp` | Abaqus simulation | Code | simulation | INP | plaintext | Input for EPANET or CalculiX |
| `.gcode` | Path for a 3D printer or mill | Code | gcode | GCOD | plaintext |  |
| `.dts` | Device tree | Code | devicetree | DTS | c |  |
| `.dtsi` | Device tree, to be included | Code | devicetree | DTS | c |  |
| `.glsl` | OpenGL shader | Code | shader | GLSL | glsl |  |
| `.hlsl` | DirectX shader | Code | shader | HLSL | glsl |  |
| `.wgsl` | WebGPU shader | Code | shader | WGSL | rust |  |
| `.diff` | Changes between two versions | Code | diff | DIFF | diff |  |
| `.patch` | Changes to apply | Code | diff | DIFF | diff |  |
| `.tex` | LaTeX document | TeX | latex | TEX | latex |  |
| `.cls` | LaTeX class | TeX | latex | TEX | latex | Visual Basic or Apex class |
| `.sty` | LaTeX style | TeX | latex | TEX | latex |  |
| `.html` | Web page | Web page | html | HTML | xml |  |
| `.htm` | Web page | Web page | html | HTML | xml |  |
| `.m` | MATLAB script | MATLAB | matlab | M | matlab | Objective-C or Mathematica source |
| `.mlx` | MATLAB live script | MATLAB | matlab | MLX |  |  |
| `.mlapp` | MATLAB app | MATLAB | matlab | APP |  |  |
| `.ipynb` | Jupyter notebook | Notebook | jupyter | IPY |  |  |
| `.cir` | SPICE circuit | Circuit | spice | CIR |  |  |
| `.spice` | SPICE circuit | Circuit | spice | SPIC | spice |  |
| `.net` | Netlist | Circuit | spice | NET |  |  |
| `.scad` | OpenSCAD model | 3D part | openscad | SCAD | openscad |  |
| `.puml` | PlantUML diagram | Drawing | plantuml | PUML | plaintext |  |
| `.mmd` | Mermaid diagram | Drawing | mermaid | MMD | plaintext |  |
| `.gv` | Graphviz graph | Drawing | graphviz | GV | plaintext |  |
| `makefile` | Make build rules | Code | make | MAKE | makefile |  |
| `gnumakefile` | Make build rules | Code | make | MAKE | makefile |  |
| `cmakelists.txt` | CMake build rules | Code | cmake | CMAK | cmake |  |
| `dockerfile` | Docker image recipe | Code | docker | DOCK | dockerfile |  |
| `gemfile` | Ruby packages | Code | ruby | GEM | ruby |  |
| `rakefile` | Ruby build rules | Code | ruby | RAKE | ruby |  |

## Text

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.txt` | Plain text | Text | plain-text | TXT |  |  |
| `.md` | Markdown | Text | markdown | MD |  |  |
| `.markdown` | Markdown | Text | markdown | MD |  |  |
| `.log` | Log | Text | plain-text | LOG |  |  |
| `.org` | Org mode notes | Text | org | ORG |  |  |
| `.rst` | reStructuredText | Text | restructured-text | RST |  |  |
| `.srt` | Subtitles | Text | subtitles | SRT |  |  |
| `.bib` | BibTeX references | TeX | references | BIB |  |  |
| `.ris` | References from a library | TeX | references | RIS |  |  |
| `.eml` | E-mail | Mail | mail | EML |  |  |
| `.msg` | Outlook e-mail | Mail | mail | MSG |  |  |
| `.mbox` | Mailbox | Mail | mail | MBOX |  |  |
| `readme` | Read this first | Text | plain-text | READ |  |  |
| `license` | Licence | Text | licence | LIC |  |  |
| `licence` | Licence | Text | licence | LIC |  |  |
| `copying` | Licence | Text | licence | LIC |  |  |
| `changelog` | What changed when | Text | plain-text | NEWS |  |  |

## Images

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.png` | PNG picture | Picture | png | PNG |  |  |
| `.jpg` | JPEG photo | Picture | jpeg | JPG |  |  |
| `.jpeg` | JPEG photo | Picture | jpeg | JPG |  |  |
| `.gif` | GIF animation | Picture | gif | GIF |  |  |
| `.webp` | WebP picture | Picture | webp | WEBP |  |  |
| `.avif` | AVIF picture | Picture | webp | AVIF |  |  |
| `.heic` | iPhone photo | Picture | jpeg | HEIC |  |  |
| `.bmp` | Bitmap | Picture | bitmap | BMP |  |  |
| `.ico` | Icon | Picture | bitmap | ICO |  |  |
| `.tif` | TIFF picture | Picture | tiff | TIFF |  |  |
| `.tiff` | TIFF picture | Picture | tiff | TIFF |  |  |
| `.raw` | Raw photo | Picture | bitmap | RAW |  | Raw samples of any kind |
| `.dng` | Raw photo, digital negative | Picture | raw-photo | DNG |  |  |
| `.cr2` | Raw photo from a Canon | Picture | raw-photo | CR2 |  |  |
| `.nef` | Raw photo from a Nikon | Picture | raw-photo | NEF |  |  |
| `.arw` | Raw photo from a Sony | Picture | raw-photo | ARW |  |  |
| `.exr` | High dynamic range picture | Picture | exr | EXR |  |  |
| `.svg` | Vector picture | Picture | svg | SVG |  |  |
| `.eps` | PostScript picture | Picture | eps | EPS |  |  |

## Page-renders

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.pdf` | PDF document | PDF | pdf | PDF |  |  |
| `.doc` | Word document | Document | word | DOC |  |  |
| `.docx` | Word document | Document | word | DOC |  |  |
| `.docm` | Word document with macros | Document | word | DOC |  |  |
| `.dot` | Word template | Document | word | DOC |  | Graphviz graph |
| `.dotx` | Word template | Document | word | DOC |  |  |
| `.odt` | OpenDocument text | Document | opendocument | ODT |  |  |
| `.rtf` | Rich text | Document | rich-text | RTF |  |  |
| `.pages` | Apple Pages document | Document | apple-pages | PAGE |  |  |
| `.wpd` | WordPerfect document | Document | rich-text | WPD |  |  |
| `.ppt` | PowerPoint slides | Slides | powerpoint | PPT |  |  |
| `.pptx` | PowerPoint slides | Slides | powerpoint | PPT |  |  |
| `.pptm` | PowerPoint slides with macros | Slides | powerpoint | PPT |  |  |
| `.pps` | PowerPoint show | Slides | powerpoint | PPT |  |  |
| `.ppsx` | PowerPoint show | Slides | powerpoint | PPT |  |  |
| `.odp` | OpenDocument slides | Slides | opendocument | ODP |  |  |
| `.key` | Apple Keynote slides | Slides | keynote | KEY |  | Private key |
| `.epub` | E-book | Book | epub | EPUB |  |  |
| `.mobi` | Kindle book | Book | kindle | MOBI |  |  |
| `.azw3` | Kindle book | Book | kindle | AZW |  |  |
| `.djvu` | Scanned book | Book | epub | DJVU |  |  |
| `.mhtml` | Saved web page | Web page | html | HTML |  |  |

## Creative

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.ai` | Illustrator artwork | Picture | illustrator | AI |  |  |
| `.psd` | Photoshop picture with layers | Picture | photoshop | PSD |  |  |
| `.xcf` | GIMP picture with layers | Picture | gimp | XCF |  |  |
| `.kra` | Krita painting | Picture | krita | KRA |  |  |
| `.procreate` | Procreate painting | Picture | procreate | PRCR |  |  |
| `.indd` | InDesign layout | Picture | indesign | INDD |  |  |
| `.afdesign` | Affinity Designer artwork | Drawing | affinity | AFD |  |  |
| `.sketch` | Sketch design | Drawing | sketch | SKCH |  |  |
| `.xd` | Adobe XD design | Drawing | adobe-xd | XD |  |  |
| `.drawio` | draw.io diagram | Drawing | drawio | DRAW |  |  |
| `.vsdx` | Visio diagram | Drawing | visio | VSD |  |  |
| `.vsd` | Visio diagram | Drawing | visio | VSD |  |  |
| `.odg` | OpenDocument drawing | Drawing | opendocument | ODG |  |  |
| `.mp4` | MP4 video | Video | video | MP4 |  |  |
| `.m4v` | MP4 video from Apple | Video | video | M4V |  |  |
| `.mov` | QuickTime video | Video | film | MOV |  |  |
| `.mkv` | Matroska video | Video | video | MKV |  |  |
| `.webm` | Web video | Video | video | WEBM |  |  |
| `.avi` | AVI video | Video | film | AVI |  |  |
| `.wmv` | Windows video | Video | film | WMV |  |  |
| `.prproj` | Premiere project | Video | premiere | PRPR |  |  |
| `.aep` | After Effects project | Video | after-effects | AEP |  |  |
| `.mp3` | MP3 sound | Sound | mp3 | MP3 |  |  |
| `.wav` | WAV recording | Sound | wave | WAV |  |  |
| `.aiff` | AIFF recording | Sound | wave | AIFF |  |  |
| `.flac` | Lossless sound | Sound | wave | FLAC |  |  |
| `.ogg` | Ogg sound | Sound | mp3 | OGG |  |  |
| `.opus` | Opus sound | Sound | mp3 | OPUS |  |  |
| `.m4a` | AAC sound | Sound | mp3 | M4A |  |  |
| `.aac` | AAC sound | Sound | mp3 | AAC |  |  |
| `.mid` | MIDI score | Sound | midi | MID |  |  |
| `.als` | Ableton Live set | Sound | ableton | ALS |  |  |
| `.blend` | Blender scene | 3D part | blender | BLND |  |  |
| `.f3d` | Fusion design | 3D part | fusion | F3D |  |  |
| `.f3z` | Fusion design with its parts | 3D part | fusion | F3Z |  |  |
| `.sldprt` | SolidWorks part | 3D part | solidworks | SLD |  |  |
| `.sldasm` | SolidWorks assembly | 3D part | solidworks | SLD |  |  |
| `.ipt` | Inventor part | 3D part | inventor | IPT |  |  |
| `.iam` | Inventor assembly | 3D part | inventor | IAM |  |  |
| `.prt` | NX or Creo part | 3D part | nx-part | PRT |  |  |
| `.par` | Solid Edge part | 3D part | nx-part | PAR |  |  |
| `.catpart` | CATIA part | 3D part | catia | CAT |  |  |
| `.fcstd` | FreeCAD design | 3D part | freecad | FCAD |  |  |
| `.dwg` | AutoCAD drawing | 3D part | autocad | DWG |  |  |
| `.dxf` | CAD drawing for exchange | 3D part | autocad | DXF |  |  |
| `.skp` | SketchUp model | 3D part | sketchup | SKP |  |  |
| `.kicad_pcb` | KiCad circuit board | Circuit | kicad | PCB |  |  |
| `.kicad_sch` | KiCad schematic | Circuit | kicad | SCH |  |  |
| `.sch` | Circuit schematic | Circuit | schematic | SCH |  |  |
| `.asc` | LTspice schematic | Circuit | spice | ASC |  | Text signature, or map heights |
| `.kicad_pro` | KiCad project | Circuit | kicad | KICD |  |  |
| `.brd` | Eagle circuit board | Circuit | circuit-board | BRD |  |  |
| `.pcb` | Circuit board | Circuit | circuit-board | PCB |  |  |
| `.gbr` | Gerber layer for a circuit board | Circuit | gerber | GERB |  |  |
| `.drl` | Drill holes for a circuit board | Circuit | gerber | DRL |  |  |
| `.gds` | Chip layout | Circuit | chip-layout | GDS |  |  |
| `.xpr` | Vivado project | Circuit | vivado | XPR |  |  |
| `.slx` | Simulink model | MATLAB | simulink | SLX |  |  |
| `.vi` | LabVIEW program | MATLAB | labview | VI |  |  |
| `.mdl` | Simulink model, older | MATLAB | simulink | MDL |  |  |
| `.fig` | MATLAB figure | MATLAB | matlab | FIG |  | Figma design |

## Block

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.yaml` | YAML settings | Data | yaml | YAML | yaml |  |
| `.yml` | YAML settings | Data | yaml | YAML | yaml |  |
| `.toml` | TOML settings | Data | toml | TOML | ini |  |
| `.ini` | Settings | Data | settings | INI | ini |  |
| `.cfg` | Settings | Data | settings | CFG | ini |  |
| `.conf` | Settings | Data | settings | CONF | ini |  |
| `.step` | STEP 3D part | 3D part | step | STEP |  |  |
| `.stp` | STEP 3D part | 3D part | step | STEP |  |  |
| `.iges` | IGES 3D surfaces | 3D part | step | IGES |  |  |
| `.igs` | IGES 3D surfaces | 3D part | step | IGES |  |  |
| `.stl` | 3D mesh for printing | 3D part | stl | STL |  |  |
| `.obj` | 3D mesh | 3D part | mesh | OBJ |  | Compiled object file on Windows |
| `.3mf` | 3D print | 3D part | stl | 3MF |  |  |
| `.ply` | 3D scan | 3D part | mesh | PLY |  |  |
| `.gltf` | 3D model for the web | 3D part | mesh | GLTF |  |  |
| `.glb` | 3D model for the web | 3D part | mesh | GLB |  |  |
| `.fbx` | 3D model with movement | 3D part | mesh | FBX |  |  |
| `.msh` | Mesh for a simulation | 3D part | simulation | MSH |  |  |
| `.kicad_sym` | KiCad symbols | Circuit | kicad | SYM |  |  |
| `.kicad_mod` | KiCad footprint | Circuit | kicad | MOD |  |  |
| `.lef` | Chip cell outlines | Circuit | chip-layout | LEF |  |  |
| `.lib` | Liberty cell timing library | Circuit | chip-layout | LIB |  | Static library on Windows |
| `.zip` | Zip archive | Archive | zip | ZIP |  |  |
| `.tar` | Tar archive | Archive | tar | TAR |  |  |
| `.tar.gz` | Tar archive, gzipped | Archive | tar | TAR |  |  |
| `.tgz` | Tar archive, gzipped | Archive | tar | TAR |  |  |
| `.tar.xz` | Tar archive, packed tighter | Archive | tar | TAR |  |  |
| `.tar.bz2` | Tar archive, packed tighter | Archive | tar | TAR |  |  |
| `.tar.zst` | Tar archive, packed tighter | Archive | tar | TAR |  |  |
| `.gz` | Gzipped file | Archive | gzip | GZ |  |  |
| `.xz` | Packed file | Archive | gzip | XZ |  |  |
| `.bz2` | Packed file | Archive | gzip | BZ2 |  |  |
| `.zst` | Zstandard packed file | Archive | gzip | ZST |  |  |
| `.7z` | 7-Zip archive | Archive | 7zip | 7Z |  |  |
| `.rar` | RAR archive | Archive | rar | RAR |  |  |
| `.ttf` | TrueType font | Font | font | TTF |  |  |
| `.otf` | OpenType font | Font | font | OTF |  |  |
| `.woff` | Web font | Font | font | WOFF |  |  |
| `.woff2` | Web font | Font | font | WOFF |  |  |
| `.mltbx` | MATLAB toolbox | MATLAB | matlab | TBX |  |  |
| `.webloc` | Web address from a Mac | Web page | web-address | URL |  |  |
| `.url` | Web address | Program | web-address | LINK |  |  |
| `.lnk` | Windows shortcut | Program | shortcut | LINK |  |  |
| `.desktop` | Linux shortcut | Program | shortcut | APP |  |  |
| `.dockerignore` | What Docker leaves out | Code | docker | DOCK | plaintext |  |
| `.gitignore` | What Git leaves out | Code | git | GIT | plaintext |  |
| `.gitattributes` | How Git treats files | Code | git | GIT | plaintext |  |
| `.gitmodules` | Other projects inside this one | Code | git | GIT | ini |  |
| `.gitconfig` | Git settings | Code | git | GIT | ini |  |
| `.bashrc` | Bash settings | Code | shell | SH | bash |  |
| `.zshrc` | Z shell settings | Code | shell | SH | bash |  |
| `.profile` | Shell settings | Code | shell | SH | bash |  |
| `.env` | Secrets and settings of a program | Data | environment | ENV | ini |  |
| `.editorconfig` | Editor settings | Data | settings | EDIT | ini |  |
| `.clang-format` | Code style | Data | settings | STYL | yaml |  |

## Data

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.csv` | Table, with commas | Table | csv | CSV |  |  |
| `.tsv` | Table, with tabs | Table | csv | TSV |  |  |
| `.xls` | Excel workbook | Table | excel | XLS |  |  |
| `.xlsx` | Excel workbook | Table | excel | XLS |  |  |
| `.xlsm` | Excel workbook with macros | Table | excel | XLS |  |  |
| `.xlsb` | Excel workbook, binary | Table | excel | XLS |  |  |
| `.ods` | OpenDocument table | Table | opendocument | ODS |  |  |
| `.numbers` | Apple Numbers table | Table | apple-numbers | NUM |  |  |
| `.json` | JSON data | Data | json | JSON | json |  |
| `.jsonl` | JSON, one record a line | Data | json | JSNL | json |  |
| `.geojson` | Map shapes in JSON | Data | map | GEO | json |  |
| `.xml` | XML data | Data | xml | XML | xml |  |
| `.db` | Database | Data | database | DB |  |  |
| `.sqlite` | SQLite database | Data | sqlite | SQL |  |  |
| `.sqlite3` | SQLite database | Data | sqlite | SQL |  |  |
| `.mdb` | Access database | Data | access | MDB |  |  |
| `.accdb` | Access database | Data | access | ACDB |  |  |
| `.parquet` | Parquet columns | Data | parquet | PARQ |  |  |
| `.feather` | Feather columns | Data | parquet | FTHR |  |  |
| `.h5` | HDF5 data | Data | hdf5 | HDF5 |  |  |
| `.hdf5` | HDF5 data | Data | hdf5 | HDF5 |  |  |
| `.nc` | NetCDF climate and ocean data | Data | hdf5 | NC |  | G-code for a milling machine |
| `.vtk` | Simulation results for ParaView | Data | simulation | VTK |  |  |
| `.vtu` | Simulation results for ParaView | Data | simulation | VTU |  |  |
| `.root` | CERN ROOT data | Data | cern-root | ROOT |  |  |
| `.npy` | NumPy array | Data | numpy | NPY |  |  |
| `.npz` | NumPy arrays | Data | numpy | NPZ |  |  |
| `.pkl` | Pickled Python object | Data | pickle | PKL |  |  |
| `.rds` | R object | Data | r | RDS |  |  |
| `.rdata` | R workspace | Data | r | RDAT |  |  |
| `.dta` | Stata data | Data | stata | DTA |  |  |
| `.sav` | SPSS data | Data | spss | SAV |  |  |
| `.sas7bdat` | SAS data | Data | sas | SAS |  |  |
| `.tfrecord` | TensorFlow records | Data | tensorflow | TFR |  |  |
| `.onnx` | Neural network for exchange | Data | onnx | ONNX |  |  |
| `.pt` | PyTorch model | Data | pytorch | PT |  |  |
| `.safetensors` | Model weights | Data | pytorch | SAFE |  |  |
| `.gguf` | Language model to run at home | Data | gguf | GGUF |  |  |
| `.vcd` | Signals of a simulation | Data | waveform | VCD |  |  |
| `.s2p` | S-parameters of a radio part | Data | s-parameters | S2P |  |  |
| `.tdms` | LabVIEW measurements | Data | labview | TDMS |  |  |
| `.pcap` | Captured network traffic | Data | network-capture | PCAP |  |  |
| `.fasta` | DNA or protein sequences | Data | dna | FA |  |  |
| `.fastq` | DNA reads with their quality | Data | dna | FQ |  |  |
| `.vcf` | Gene variants | Data | dna | VCF |  | Contact card |
| `.bam` | Aligned DNA reads | Data | dna | BAM |  |  |
| `.pdb` | Protein structure | Data | molecule | PDB |  | Debug symbols on Windows |
| `.cif` | Crystal structure | Data | molecule | CIF |  |  |
| `.xyz` | Atoms of a molecule | Data | molecule | XYZ |  | Points of a 3D scan |
| `.dcm` | Medical scan | Data | dicom | DCM |  |  |
| `.nii` | Brain scan | Data | dicom | NII |  |  |
| `.nii.gz` | Brain scan, gzipped | Data | dicom | NII |  |  |
| `.fits` | Telescope data | Data | telescope | FITS |  |  |
| `.las` | Laser scan of a landscape | Data | laser-scan | LAS |  |  |
| `.shp` | Map shapes | Data | map | SHP |  |  |
| `.kml` | Places on a globe | Data | map | KML |  |  |
| `.gpx` | Track of a walk | Data | map | GPX |  |  |
| `.mat` | MATLAB data | MATLAB | matlab | MAT |  |  |
| `.ics` | Calendar | Calendar | calendar | ICS |  |  |
| `.vcs` | Calendar, older | Calendar | calendar | VCS |  |  |

## Diagram

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.excalidraw` | Excalidraw drawing | Drawing | excalidraw | EXCA |  |  |
| `.excalidraw.png` | Excalidraw drawing in a picture | Drawing | excalidraw | EXCA |  |  |
| `.excalidraw.svg` | Excalidraw drawing in a picture | Drawing | excalidraw | EXCA |  |  |

## Binaries

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
| `.hex` | Firmware as hex text | Firmware | firmware | HEX |  |  |
| `.bin` | Raw binary | Firmware | firmware | BIN |  |  |
| `.elf` | Linked program for Linux or a chip | Firmware | elf | ELF |  |  |
| `.axf` | Linked program for an Arm chip | Firmware | elf | AXF |  |  |
| `.uf2` | Firmware to drop on a board | Firmware | firmware | UF2 |  |  |
| `.bit` | FPGA bitstream | Firmware | vivado | BIT |  |  |
| `.dfu` | Firmware update | Firmware | firmware | DFU |  |  |
| `.exe` | Windows program | Program | exe | EXE |  |  |
| `.com` | DOS program | Program | exe | COM |  |  |
| `.scr` | Windows screen saver | Program | exe | SCR |  |  |
| `.dll` | Windows library | Program | exe | DLL |  |  |
| `.msi` | Windows installer | Program | exe | MSI |  |  |
| `.msix` | Windows app package | Program | exe | MSIX |  |  |
| `.app` | Mac program | Program | mac | APP |  |  |
| `.dmg` | Mac installer | Program | mac | DMG |  |  |
| `.dylib` | Mac library | Program | mac | DYLB |  |  |
| `.so` | Linux library | Program | linux | SO |  |  |
| `.ko` | Linux kernel module | Program | linux | KO |  |  |
| `.o` | Compiled object file | Program | elf | O |  |  |
| `.a` | Static library | Program | elf | A |  |  |
| `.out` | Compiled program | Program | linux | OUT |  | Results in plain text |
| `.run` | Linux installer | Program | linux | RUN |  |  |
| `.deb` | Debian package | Program | deb | DEB |  |  |
| `.rpm` | Red Hat package | Program | rpm | RPM |  |  |
| `.appimage` | Linux program in one file | Program | appimage | APPI |  |  |
| `.snap` | Snap package | Program | snap | SNAP |  |  |
| `.apk` | Android app | Program | android | APK |  |  |
| `.jar` | Java program | Program | java | JAR |  |  |
| `.class` | Compiled Java | Program | java | CLAS |  |  |
| `.pyc` | Compiled Python | Program | python | PYC |  |  |
| `.pyz` | Python program in one file | Program | python-package | PYZ |  |  |
| `.whl` | Python package | Program | python-package | WHL |  |  |
| `.wasm` | WebAssembly | Program | webassembly | WASM |  |  |
| `.iso` | Disc image | Disk image | disk | ISO |  |  |
| `.img` | Disk image | Disk image | disk | IMG |  |  |
| `.vdi` | VirtualBox disk | Disk image | disk | VDI |  |  |
| `.vmdk` | VMware disk | Disk image | disk | VMDK |  |  |
| `.qcow2` | QEMU disk | Disk image | disk | QCOW |  |  |

## Unknown

Everything that is not listed. It shows a question mark and the first four letters of its ending.

A few endings that Windows and others start by themselves have no line of their own either: `.application`, `.appx`, `.appxbundle`, `.chm`, `.cpl`, `.flatpakref`, `.gadget`, `.hta`, `.inf`, `.jnlp`, `.jse`, `.msc`, `.msixbundle`, `.pif`, `.pyzw`, `.reg`, `.sct`, `.vbe`, `.wsc`, `.wsf`, `.wsh`, `.xll`. They count as programs, so Corkboard shows them in their folder and never starts them.
