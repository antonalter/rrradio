# Season "Platform Zero". The notices are dry service information. Under them, three layers a listener can dig into:
# 1. each station whispers one word; collected across the seven stations they make one sentence;
# 2. a faint numbers-station voice reads digits after every notice (the station's own number on the ring line, then the slot);
# 3. played backwards, the tail of every notice says the next station's word.
SENTENCE = ['the', 'radio', 'is', 'listening', 'to', 'you', 'back']
ORDER = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste']
WORD = dict(zip(ORDER, SENTENCE))
NAME = {'fresh': 'Arrivals', 'tube': 'Lakefield', 'global': 'Global Groove', 'club': 'Union Square', 'clock': 'State Library', 'cellar': 'Powerhouse', 'taste': 'Deepot'}
LINES = {
 'fresh':  ["Arrivals. Gate zero is now open.", "Arrivals. Unclaimed sounds are kept for one night.", "Arrivals. Please check that you are complete."],
 'tube':   ["Lakefield. Water level normal.", "Lakefield. Visibility, one song.", "Lakefield. The last ferry is still leaving."],
 'global': ["Global Groove. All clocks on this platform are correct.", "Global Groove. Connections to everywhere. Delayed by one beat.", "Global Groove. Local time, unknown."],
 'club':   ["Union Square. This is the centre. Stand back from the centre.", "Union Square. Platform busy. Keep moving.", "Union Square. All lines terminate here."],
 'clock':  ["State Library. Silence is in effect.", "State Library. Overdue, one memory.", "State Library. Last call for returns."],
 'cellar': ["Powerhouse. Current flowing normally.", "Powerhouse. Do not leave signals unattended.", "Powerhouse. Night shift, present."],
 'taste':  ["Deepot. Depth increasing.", "Deepot. Everything here was found.", "Deepot. Terminus. Begin again."],
}
ARRIVE = {k: f"Next stop. {v}." for k, v in NAME.items()}
