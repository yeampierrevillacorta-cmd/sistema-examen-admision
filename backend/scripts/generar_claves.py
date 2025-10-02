#!/usr/bin/env python3
"""
generar_claves.py - Script para generar un archivo CSV con las claves de respuestas correctas

Este script genera un conjunto de respuestas correctas para un examen de 100 preguntas
y las guarda en un archivo CSV.
"""

import csv
import random
import os

def generar_clave_respuesta():
    """Genera una respuesta correcta aleatoria: A, B, C o D."""
    return random.choice(['A', 'B', 'C', 'D'])

def generar_claves(num_preguntas=100):
    """Genera claves de respuestas para un examen y las guarda en un archivo CSV."""
    # Crear directorio de datos si no existe
    data_dir = "../data"
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
    
    archivo_salida = os.path.join(data_dir, "claves.csv")
    
    print(f"Generando claves para {num_preguntas} preguntas...")
    
    with open(archivo_salida, 'w', newline='') as f:
        writer = csv.writer(f)
        
        # Escribir encabezado
        encabezado = [f"P{i+1}" for i in range(num_preguntas)]
        writer.writerow(encabezado)
        
        # Generar y escribir respuestas correctas
        respuestas_correctas = [generar_clave_respuesta() for _ in range(num_preguntas)]
        writer.writerow(respuestas_correctas)
    
    print(f"Archivo generado: {archivo_salida}")
    print("Primeras 10 respuestas correctas:")
    
    # Mostrar las primeras respuestas para verificación
    with open(archivo_salida, 'r') as f:
        reader = csv.reader(f)
        next(reader)  # Saltar encabezado
        for row in reader:
            print(row[:10])
            break
    
    return archivo_salida

if __name__ == "__main__":
    generar_claves()