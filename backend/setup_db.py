#!/usr/bin/env python3
"""
setup_db.py - Script para configurar la base de datos PostgreSQL

Este script crea la base de datos y las tablas necesarias para almacenar
los resultados de la evaluación de exámenes.
"""

import os
import sys
import psycopg2
from psycopg2 import sql

def setup_database():
    """Configura la base de datos para almacenar los resultados de la evaluación."""
    
    # Parámetros de conexión (deberían obtenerse de variables de entorno en producción)
    dbname = "postgres"  # Base de datos por defecto para crear la nueva
    user = "postgres"
    password = "12345Yeam"
    host = "localhost"
    port = "5432"
    
    target_dbname = "exam_results"
    
    try:
        # Conectar a la base de datos por defecto
        print("Conectando a PostgreSQL...")
        conn = psycopg2.connect(
            dbname=dbname,
            user=user,
            password=password,
            host=host,
            port=port
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # Verificar si la base de datos ya existe
        cursor.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = %s", (target_dbname,))
        exists = cursor.fetchone()
        
        if not exists:
            print(f"Creando base de datos '{target_dbname}'...")
            cursor.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(target_dbname)))
        else:
            print(f"La base de datos '{target_dbname}' ya existe.")
        
        # Cerrar la conexión actualy
        cursor.close()
        conn.close()
        
        # Conectar a la nueva base de datos
        conn = psycopg2.connect(
            dbname=target_dbname,
            user=user,
            password=password,
            host=host,
            port=port
        )
        cursor = conn.cursor()
        
        # Crear tabla para los resultados de exámenes
        print("Creando tablas...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS exam_results (
            id SERIAL PRIMARY KEY,
            exam_id VARCHAR(5) NOT NULL UNIQUE,
            score REAL NOT NULL,
            correct_answers INTEGER,
            incorrect_answers INTEGER,
            invalid_answers INTEGER NOT NULL,
            evaluation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
        
        # Crear tabla para estadísticas
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS exam_statistics (
            id SERIAL PRIMARY KEY,
            total_exams INTEGER NOT NULL,
            average_score REAL NOT NULL,
            min_score REAL NOT NULL,
            max_score REAL NOT NULL,
            processing_time REAL NOT NULL,
            evaluation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
        
        conn.commit()
        print("Configuración de la base de datos completada con éxito.")
        
    except Exception as e:
        print(f"Error al configurar la base de datos: {e}")
        return False
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
    
    return True

