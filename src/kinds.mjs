// Every kind of file Corkboard knows: which family it belongs to, what stands on its tag, and whether it is code.
export const FAMILIES = {
  document: { c: '#4c82cf', word: 'Document' }, slides: { c: '#dd6c40', word: 'Slides' }, table: { c: '#3f9461', word: 'Table' }, pdf: { c: '#c9493b', word: 'PDF' },
  text: { c: '#7d7468', word: 'Text' }, tex: { c: '#2f8f8a', word: 'TeX' }, picture: { c: '#8a5fbf', word: 'Picture' }, video: { c: '#b04a86', word: 'Video' }, sound: { c: '#c77a1e', word: 'Sound' },
  archive: { c: '#8a7a68', word: 'Archive' }, '3d': { c: '#6b63b5', word: '3D part' }, circuit: { c: '#2f8a5b', word: 'Circuit' }, matlab: { c: '#c98524', word: 'MATLAB' },
  code: { c: '#3b6ea8', word: 'Code' }, notebook: { c: '#d0762b', word: 'Notebook' }, data: { c: '#5d7f3f', word: 'Data' }, web: { c: '#2d88b5', word: 'Web page' }, drawing: { c: '#6a5fd0', word: 'Drawing' },
  book: { c: '#9a5a3c', word: 'Book' }, mail: { c: '#4a78a8', word: 'Mail' }, calendar: { c: '#c9493b', word: 'Calendar' }, font: { c: '#5a5148', word: 'Font' }, firmware: { c: '#4f6a72', word: 'Firmware' },
  program: { c: '#5b5b66', word: 'Program' }, disk: { c: '#66727c', word: 'Disk image' }, plain: { c: '#8d857a', word: 'File' },
};
// family: endings, each 'ending', 'ending=TAG' or 'ending=TAG:language'. A language makes it code that can become a reel.
const KINDS = {
  document: 'doc docx=DOC docm=DOC dot=DOC dotx=DOC odt rtf pages=PAGE wpd', slides: 'ppt pptx=PPT pptm=PPT pps=PPT ppsx=PPT odp key', table: 'xls xlsx=XLS xlsm=XLS xlsb=XLS ods numbers=NUM csv tsv',
  pdf: 'pdf', text: 'txt md markdown=MD log org rst', tex: 'tex=TEX:latex bib cls=TEX:latex sty=TEX:latex',
  picture: 'png jpg jpeg=JPG gif webp bmp tif=TIFF tiff svg heic psd ai eps xcf raw dng', video: 'mp4 mov mkv webm avi m4v wmv', sound: 'mp3 wav flac ogg opus m4a aac aiff=AIFF',
  archive: 'zip tar tar.gz=TAR tgz=TAR tar.xz=TAR tar.bz2=TAR gz xz bz2 7z rar zst', '3d': 'step=STEP stp=STEP iges=IGES igs=IGES stl obj 3mf f3d f3z sldprt=SLD sldasm=SLD ipt iam prt par catpart=CAT fcstd=FCAD blend=BLND dwg dxf scad=SCAD skp',
  circuit: 'kicad_pcb=PCB kicad_sch=SCH kicad_pro=KICD sch brd pcb gbr=GERB asc cir spice=SPICE:spice net=NET', matlab: 'm=M:matlab mlx mat slx mdl fig mlapp=APP mltbx=TBX',
  code: 'c=C:c h=H:c cpp=C++:cpp cc=C++:cpp cxx=C++:cpp hpp=H++:cpp hh=H++:cpp ino=INO:cpp cs=C#:csharp java=JAVA:java kt=KT:kotlin swift=SWFT:swift go=GO:go rs=RS:rust zig=ZIG py=PY:python pyw=PY:python js=JS:javascript mjs=JS:javascript cjs=JS:javascript jsx=JSX:javascript ts=TS:typescript tsx=TSX:typescript rb=RB:ruby php=PHP:php pl=PL:perl lua=LUA:lua r=R:r jl=JL:julia hs=HS:haskell scala=SCAL:scala dart=DART:dart f90=F90:fortran f=F:fortran for=F:fortran asm=ASM:x86asm s=ASM:x86asm v=V:verilog sv=SV:verilog vhd=VHDL:vhdl vhdl=VHDL:vhdl sql=SQL:sql css=CSS:css scss=SCSS:scss sh=SH:bash bash=SH:bash zsh=SH:bash fish=SH:bash bat=BAT:dos cmd=CMD:dos ps1=PS1:powershell vbs=VBS:vbscript cmake=CMAK:cmake ld=LD dts=DTS:c dtsi=DTS:c glsl=GLSL:glsl diff=DIFF:diff patch=DIFF:diff',
  notebook: 'ipynb=IPY', data: 'json=JSON:json xml=XML:xml yaml=YAML:yaml yml=YAML:yaml toml=TOML:ini ini=INI:ini cfg=CFG:ini conf=CONF:ini parquet=PARQ h5=HDF5 hdf5=HDF5 npy npz pkl db sqlite=SQL sqlite3=SQL geojson=GEO:json tfrecord=TFR nc root',
  web: 'html=HTML:xml htm=HTML:xml webloc=URL mhtml=HTML', drawing: 'excalidraw=EXCA drawio=DRAW vsdx=VSD vsd fig odg afdesign=AFD', book: 'epub mobi azw3=AZW djvu=DJVU', mail: 'eml msg mbox=MBOX', calendar: 'ics vcs',
  font: 'ttf otf woff woff2=WOFF', firmware: 'hex bin elf uf2 dfu axf', program: 'exe msi bat=BAT com scr pif deb rpm appimage=APPI apk dmg jar run flatpakref=FLAT snap desktop=APP lnk=LINK app hta msc reg cpl url=LINK wsf wsh jse vbe wsc sct pyz=PYZ pyzw=PYZ msix msixbundle=MSIX appx appxbundle=APPX application=APP chm xll inf gadget=GADG jnlp', disk: 'iso img vdi vmdk=VMDK qcow2=QCOW',
};
const RUNS = new Set('sh bash zsh fish bat cmd ps1 vbs js mjs cjs py pyw rb pl php lua'.split(' ')); // code that some computers start on a double-click
const NAMES = { makefile: ['code', 'MAKE', 'makefile'], gnumakefile: ['code', 'MAKE', 'makefile'], 'cmakelists.txt': ['code', 'CMAK', 'cmake'], dockerfile: ['code', 'DOCK', 'dockerfile'] };
const BY = new Map();
for (const [family, list] of Object.entries(KINDS)) for (const w of list.split(' ')) {
  const [, ext, tag, lang] = /^([^=]+)(?:=([^:]+))?(?::(.+))?$/.exec(w);
  if (!BY.has(ext)) BY.set(ext, { family, tag: tag || ext.toUpperCase().slice(0, 4), lang });
}

/** The last part of a path, whichever computer it was written on. */
export const title = (p) => String(p).split(/[\\/]/).filter(Boolean).at(-1) || '';
export function extOf(name) {
  const n = title(name).toLowerCase(), two = /[^.]\.(tar\.(?:gz|xz|bz2|zst))$/.exec(n);
  return two ? two[1] : /[^.].*\.([^.\s]+)$/.exec(n)?.[1] || '';
}
export function kindOf(name) {
  const whole = NAMES[title(name).toLowerCase()], ext = extOf(name), k = whole ? { family: whole[0], tag: whole[1], lang: whole[2] } : BY.get(ext) || { family: 'plain', tag: ext.toUpperCase().slice(0, 4) };
  const out = { family: k.family, tag: k.tag, c: FAMILIES[k.family].c, word: FAMILIES[k.family].word, known: !!whole || BY.has(ext) };
  if (k.lang) out.lang = k.lang;
  if (!whole && RUNS.has(ext)) out.runs = true;
  return out;
}

const MARKS = [[/^cmakelists\.txt$/i, 'CMake'], [/^platformio\.ini$/i, 'PlatformIO'], [/^package\.json$/i, 'Node'], [/^cargo\.toml$/i, 'Rust'], [/^go\.mod$/i, 'Go'], [/^(pyproject\.toml|setup\.py|requirements\.txt)$/i, 'Python'], [/\.(sln|vcxproj|csproj)$/i, 'Visual Studio'],
  [/^(build\.gradle(\.kts)?|pom\.xml)$/i, 'Java'], [/\.prj$/i, 'MATLAB'], [/\.kicad_pro$/i, 'KiCad'], [/\.xcodeproj$/i, 'Xcode'], [/^(makefile|gnumakefile|meson\.build)$/i, 'Make'], [/\.ino$/i, 'Arduino'], [/^\.(vscode|idea)$/i, 'Project'], [/^\.git$/i, 'Git']];
/** What kind of project a folder holds, going by the names in it, or null. */
export const isProject = (names) => MARKS.find(([re]) => names.some((n) => re.test(n)))?.[1] || null;
