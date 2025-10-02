#!/usr/bin/env python3
"""
generar_examenes.py - Script para generar archivos CSV con respuestas de exámenes aleatorias

Este script genera un conjunto de respuestas de exámenes aleatorias para estudiantes,
cada uno con 100 preguntas, y las guarda en un archivo CSV.
"""

import csv
import random
import os
import sys
import time
from tqdm import tqdm

def generar_id(num):
    """Genera un ID de 5 dígitos con ceros a la izquierda."""
    return f"{num:05d}"

def generar_respuesta():
    """Genera una respuesta aleatoria: A, B, C, D o * (inválida)."""
    respuestas = ['A', 'B', 'C', 'D', '*']
    pesos = [0.22, 0.22, 0.22, 0.22, 0.12]
    return random.choices(respuestas, weights=pesos)[0]

def generar_examenes(num_examenes=1000, num_preguntas=100):
    """Genera respuestas aleatorias para exámenes y las guarda en un archivo CSV."""
    # Crear directorio de datos si no existe
    data_dir = "../data"
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
    
    archivo_salida = os.path.join(data_dir, "examenes.csv")
    
    print(f"Generando {num_examenes} exámenes con {num_preguntas} preguntas cada uno...")
    
    with open(archivo_salida, 'w', newline='') as f:
        writer = csv.writer(f)
        
        # Escribir encabezado
        encabezado = ["ID"] + [f"P{i+1}" for i in range(num_preguntas)]
        writer.writerow(encabezado)
        
        # Generar y escribir respuestas aleatorias para cada examen
        inicio = time.time()
        
        for i in tqdm(range(num_examenes)):
            id_estudiante = generar_id(i + 1)
            respuestas = [generar_respuesta() for _ in range(num_preguntas)]
            writer.writerow([id_estudiante] + respuestas)
            
        fin = time.time()
    
    print(f"Archivo generado: {archivo_salida}")
    print(f"Tiempo de generación: {fin - inicio:.2f} segundos")
    
    return archivo_salida

if __name__ == "__main__":
    
    # Obtener número de exámenes desde argumentos de línea de comandos
    num_examenes = 1000  # valor por defecto
    if len(sys.argv) > 1:
        try:
            num_examenes = int(sys.argv[1])
        except ValueError:
            print("Número de exámenes inválido, usando 1000 por defecto")
    
    generar_examenes(num_examenes)