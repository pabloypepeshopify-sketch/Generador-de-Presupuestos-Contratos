"""Quién sale en «7 noches» parte 3: (rótulo, muñeco base, ropa, pelo, tono). Los nombres son de quienes comentaron en Instagram, sin emojis."""
AR, DR = '@AprilGomez-r1d', '@Diego-d7q2o'
PROPIOS = {AR: 'april', DR: 'diego', '@mariangel_fer.15': 'mari', '@erikdetresnombres': 'erik', '@benjitaamaro15': 'benj', '@ferrann0902': 'ferr', '@fqplanner': 'fq', '@brandon_r308': 'bran', 'Chap': 'chap', 'Bruno': 'brun', 'Cayeelopez_01': 'caye', 'Murciélago': 'murc', 'Mathi': 'math'}
MESERO, SERPIENTE = '@peruanofemboy', '@andres_77729'   # salen sirviendo y con el sombrero; no se sabe qué nombre de la lista tienen
RESTO = ['Mario', 'gerardo de la cruz', 'Tarantino', 'E', 'user no encontrado', 'nose:v', 'Biel', 'Red', 'CrisVixCL', '@Amaya', '@∆dri0422', 'Francesc Menaches', 'Julian_111', 'Ekaitz Ventura Larracoechea', 'R de Repi', 'haritz22_rueda', '{sntgo}', 'Renzo Cocco', '@¿?', 'soootoo', 'Trinn', 'Yhamri_17', 'Nicole Garrel', 'Jhojan David', 'ian lopez garcia', '3Martin3amaya3', 'Póker', '_aUsi_lls-5', 'La reencarnacion de cantarel', 'elpapupro.1234', 'C.S.G']
BASES = {'Mario': 'q6', 'gerardo de la cruz': 'q1', 'Tarantino': 'q8', 'E': 'q2', 'user no encontrado': 'q7', 'nose:v': 'q2', 'Biel': 'q1', 'Red': 'q3', 'CrisVixCL': 'q5', '@Amaya': 'q4', '@∆dri0422': 'q3', 'Francesc Menaches': 'q8', 'Julian_111': 'q7', 'Ekaitz Ventura Larracoechea': 'q8', 'R de Repi': 'q2', 'haritz22_rueda': 'q1', '{sntgo}': 'q1', 'Renzo Cocco': 'q6', '@¿?': 'q7', 'soootoo': 'q2', 'Trinn': 'q5', 'Yhamri_17': 'q3', 'Nicole Garrel': 'q4', 'Jhojan David': 'q7', 'ian lopez garcia': 'q1', '3Martin3amaya3': 'q3', 'Póker': 'q2', '_aUsi_lls-5': 'q5', 'La reencarnacion de cantarel': 'q6', 'elpapupro.1234': 'q8', 'C.S.G': 'q7'}
assert len(PROPIOS) + len(RESTO) == 44 and set(RESTO) == set(BASES)
# sillas ocupadas (fila, columna) en damero; April y Diego, delante
ASIENTOS = [(k, c) for k in range(9) for c in range(10) if (k + c) % 2 == 0]
def reparto():
    import random
    rg = random.Random(11); N = [n for n in list(PROPIOS) + RESTO if n not in (AR, DR)]; rg.shuffle(N); A = [a for a in ASIENTOS if a not in ((8, 4), (8, 6), (0, 0))]; return [(AR, (8, 4)), (DR, (8, 6))] + list(zip(N, A))
