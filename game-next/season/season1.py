# Season one: The Ring Line. Every line is said like a plain notice of a transit system, and means a second thing.
# Under each, backwards, a whisper: the other side of the notice. Played in reverse, it can be heard.
LINES = {
 'fresh':  [("Arrivals. Passengers who have not left yet, please wait here.", "you landed before you took off"),
            ("Arrivals. Your luggage is already playing.", "nobody claimed the last one"),
            ("Arrivals. Please keep your new things close.", "they will be old by morning")],
 'tube':   [("Lakefield. Doors open on the side you came from.", "the lake remembers your face"),
            ("Lakefield. Ferries run when the fog allows.", "the fog has not allowed for years"),
            ("Lakefield. Stand clear of the edge, it is wider than it looks.", "the tent is still warm")],
 'global': [("Global Groove. Change here for every other place.", "every other place changes here"),
            ("Global Groove. The cable car is not stopping. Wave.", "they wave back from the peaks"),
            ("Global Groove. Local time is whatever the drum says.", "the drum is older than the clock")],
 'club':   [("Union Square. This train terminates where it started.", "the middle has no middle"),
            ("Union Square. Please do not stop dancing on the stairs.", "the stairs keep count"),
            ("Union Square. All lines meet here, and leave changed.", "you are one of the lines")],
 'clock':  [("State Library. Quiet carriage.", "return what you borrowed before it returns you"),
            ("State Library. Please return all sounds by closing time.", "closing time was yesterday"),
            ("State Library. Reading lamps are on request.", "someone is reading you")],
 'cellar': [("Haunted Powerhouse. Do not touch the cables.", "they are listening"),
            ("Haunted Powerhouse. Staff only, after the last shift.", "the last shift never left"),
            ("Haunted Powerhouse. Lights may flicker in time.", "the turbine knows your song")],
 'taste':  [("Deepot. Please take everything you dug up with you.", "it was digging for you"),
            ("Deepot. The last carriage is yours.", "it was always yours"),
            ("Deepot. End of the line, start of the other one.", "the rings close here")],
}
ARRIVE = {'fresh': "Next stop. Arrivals.", 'tube': "Next stop. Lakefield.", 'global': "Next stop. Global Groove.", 'club': "Next stop. Union Square.",
          'clock': "Next stop. State Library.", 'cellar': "Next stop. Haunted Powerhouse.", 'taste': "Next stop. Deepot."}
