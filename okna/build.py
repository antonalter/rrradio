"""python3 okna/build.py [out.html] : puts yard.js, tracks.json and marks.json into template.html. Stdlib only."""
import pathlib,sys
D=pathlib.Path(__file__).parent
s=(D/'template.html').read_text().replace('/*YARD*/',(D/'yard.js').read_text()).replace('/*TRACKS*/[]',(D/'tracks.json').read_text().strip().replace('</','<\\/')).replace('/*MARKS*/{}',(D/'marks.json').read_text().strip())
pathlib.Path(sys.argv[1] if len(sys.argv)>1 else D/'index.html').write_text(s)
