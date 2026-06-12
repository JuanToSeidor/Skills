"use client";

import React, { useState } from "react";
import Image from "next/image";
import { CaralIcon } from 'iconcaral2';
import { Footer } from "@/components/footer";

import {
  Button,
  Chip,
  Accordion,
  Steps
} from "caralstable";

import { CourseCard } from "@/components/CourseCard";

export default function Home() {
  const [activeTab, setActiveTab] = useState(0);

  const courses = [
    {
      title: "Crestone Basic",
      description: "Introducción a la herramienta, desde la instalación hasta creación de flujos.",
      variant: "success",
      badge: "New",
      duration: "7h 20 min",
      lessons: "8 Lecciones",
      icon: "⭐",
      backgroundImage: "/img/crestonebasic.png",

    },
    {
      title: "Crestone Advance",
      description: "Optimización de flujos complejos y gestión avanzada de datos en la nube.",
      variant: "success",
      badge: "New",
      duration: "2h 50 min",
      lessons: "2 Lecciones",
      icon: "⭐",
      backgroundImage: "/img/crestonead.png",

    },
    {
      title: "Daiana Basic",
      description: "Entiende los fundamentos de IA aplicada y automatización con Daiana.",
      variant: "info",
      badge: "Proximamente",
      duration: "-",
      lessons: "-",
      icon: "⭐",
      backgroundImage: "/img/daiana.png",
    }
  ];

  return (
    <main className=" flex flex-col w-full min-h-screen relative overflow-x-hidden">
      {/* Hero Section */}
      <section className="flex flex-col gap-6 items-center justify-center min-h-[563px] p-4 relative w-full z-[8] mt-10">

        <div className="absolute inset-0 -top-[250] -left-[350] -z-[10]" >
          <img src="/img/haz/5.png" width={900} height={900} className="transform -rotate-[160deg]" alt="" />
        </div>
        <h1 className="title">
          Domina la tecnología que <br />
          <span className="bg-clip-text bg-gradient-to-r from-[#66b6ff] to-[#0191ff] text-transparent">impulsa tu negocio</span>
        </h1>
        <p className="text-lg md:text-[20px] text-slate-900 text-center tracking-tight max-w-[800px] z-10 relative">
          Aprende, practica y certifícate en los productos de SEIDOR Analytics con una plataforma diseñada para equipos reales.
        </p>
        <div className="flex gap-4 items-start relative z-10 mt-2">
          <Button variant="info" size="lg">
            Comenzar ahora
          </Button>
          <Button variant="light" size="lg">
            Explorar cursos
          </Button>
        </div>
        <p className="font-medium text-sm text-slate-500 z-10 relative mt-4">
          Desde SAP hasta IA aplicada: todo en un solo lugar.
        </p>
      </section>

      {/* Marcas Section */}
      <section className="flex flex-wrap gap-8 md:gap-[106px] items-center justify-center py-6 relative w-full z-[7]">
        <CaralIcon name="Crestone" size={50} />
        <CaralIcon name="Daiana" size={50} />
        <CaralIcon name="Harbinger" size={50} />
        <CaralIcon name="Doxa" size={50} />
        <CaralIcon name="SAP" size={50} />
      </section>

      {/* Courses Section */}
      <section className="flex flex-col items-center px-4 py-10 relative w-full z-[6]">
        <div className="flex flex-col gap-6 items-start max-w-[1600px] w-full">
          <h2 className="font-semibold text-xl md:text-[24px] text-slate-900 tracking-tight">
            Capacitación enfocada en lo que realmente usas
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_163px] gap-4 w-full">
            {courses.map((course: any, index) => (
              <CourseCard
                key={index}
                title={course.title}
                description={course.description}
                badge={course.badge}
                duration={course.duration}
                lessons={course.lessons}
                icon={course.icon}
                backgroundImage={course.backgroundImage}
              />
            ))}

            {/* "Ver mas" card */}
            <div className="flex flex-col gap-4 items-center justify-center p-4 min-h-[300px] md:h-full border-2 border-dashed border-slate-400 bg-transparent rounded-lg cursor-pointer hover:bg-slate-300/50 transition-colors">
              <Button iconName="plus" variant="ghost" isIconButton />
              <span className="font-medium text-sm text-slate-500 text-center">Ver mas</span>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition */}
      <section className="flex justify-center px-4 py-16 relative w-full z-[5] ">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-[1600px] w-full items-center">
          <div className="flex flex-col gap-6">
            <h2 className="font-bold text-3xl md:text-[36px] leading-tight tracking-tight">
              Más que capacitación, <br />
              <span className="bg-clip-text bg-gradient-to-r from-[#66b6ff] to-[#0191ff] text-transparent">una ventaja competitiva</span>
            </h2>
            <div className="text-base md:text-[18px] leading-relaxed mb-4">
              <p>Skills nace para resolver un problema concreto: las herramientas evolucionan más rápido que el conocimiento.</p>
              <br />
              <p>Con Skills, tu equipo aprende directamente sobre los productos que utiliza, con contenido práctico, actualizado y orientado a resultados.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div className="flex gap-3 items-center">
                <Chip variant="info" justIcon iconName="bookmark" hasBorder />
                <span className="font-medium text-sm md:text-base">Contenido oficial SEIDOR</span>
              </div>
              <div className="flex gap-3 items-center">
                <Chip variant="success" justIcon iconName="arrowPointer" hasBorder />
                <span className="font-medium text-sm md:text-base">Enfoque práctico, no teórico</span>
              </div>
              <div className="flex gap-3 items-center">
                <Chip variant="warning" justIcon iconName="bus" hasBorder />
                <span className="font-medium text-sm md:text-base">Rutas de aprendizaje por rol</span>
              </div>
              <div className="flex gap-3 items-center">
                <Chip variant="sakura" justIcon iconName="cloudUp" hasBorder />
                <span className="font-medium text-sm md:text-base">Actualizaciones constantes</span>
              </div>
            </div>
            <div>
              <Button variant="info" size="lg">Conocer más</Button>
            </div>
          </div>
          <div className="relative w-full rounded-xl overflow-hidden shadow-sm">
            <Image 
              src="/img/ventaja.png" 
              alt="Ventajas competitivas" 
              width={1200}
              height={900}
              className="w-full h-auto"
            />
          </div>
        </div>
      </section>

      {/* Certifications Section */}
      <section className="flex justify-center px-4 py-8 relative w-full z-[4]">
        <div className="bg-seidor-main w-full max-w-[1600px] rounded-2xl p-8 md:p-12 flex flex-col md:flex-row gap-8">
          <div className="flex flex-col justify-center text-white md:w-1/3 shrink-0">
            <h2 className="font-semibold text-2xl md:text-[28px] leading-tight mb-4">
              Consigue certificaciones y avanza en tu carrera profesional
            </h2>
            <p className="text-slate-300 text-base">
              Prepárate para certificaciones con cursos exhaustivos, exámenes de prueba y certificados oficiales.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 flex-1">
            <div className="bg-[#263c7a] flex flex-col gap-4 p-4 rounded-xl border border-white/5">
              <div className="bg-slate-200 h-32 relative rounded-lg overflow-hidden">
                <Image src="/img/extdatos.png" alt="" fill className="object-cover" />
              </div>
              <div className="flex flex-col text-white">
                <span className="font-semibold text-lg">Extracción de datos</span>
                <span className="text-xs text-slate-300 mt-1">Crestone, Datalake y SAP</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 flex flex-col gap-4 p-4 rounded-xl opacity-60">
              <div className="bg-white/10 flex items-center justify-center h-32 rounded-lg">
                <span className="font-medium text-xs text-white/70 uppercase tracking-wider">Proximamente</span>
              </div>
              <div className="flex flex-col text-white">
                <span className="font-semibold text-lg">IA en Datos</span>
                <span className="text-xs text-white/70 mt-1">Daiana, SAP y Daiana Studio</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 flex flex-col gap-4 p-4 rounded-xl opacity-60">
              <div className="bg-white/10 flex items-center justify-center h-32 rounded-lg">
                <span className="font-medium text-xs text-white/70 uppercase tracking-wider">Proximamente</span>
              </div>
              <div className="flex flex-col text-white">
                <span className="font-semibold text-lg leading-tight">Comunicación Empresarial</span>
                <span className="text-xs text-white/70 mt-1">Harbinguer API</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="flex flex-col items-center py-16 px-4 relative w-full z-[3]">
        <h2 className="font-bold text-3xl md:text-[40px] text-center leading-tight mb-12">
          Aprende a tu ritmo <br />
          <span className="bg-clip-text bg-gradient-to-r from-[#66b6ff] to-[#0191ff] text-transparent">Aplica en tiempo real</span>
        </h2>
        <div className="w-full max-w-[1600px]" style={{
          color: "var(--color-neutral-800)"
        }}>
          <Steps
            className="w-full"
            
            steps={[
              {
                label: "Explora rutas de aprendizaje",
                status: "default",
                description: "Encuentra contenido según tu rol o necesidad.",
                hideConnector: false
              },
              {
                label: "Aprende con casos reales",
                status: "default",
                description: "Ejercicios basados en escenarios reales (no ejemplos genéricos).",
                hideConnector: false
              },
              {
                label: "Practica en entornos guiados",
                status: "default",
                description: "Aplica lo aprendido en flujos similares a producción.",
                hideConnector: false
              },
              {
                label: "Certifícate",
                status: "default",
                description: "Valida tus conocimientos con evaluaciones oficiales.",
                hideConnector: true
              }
            ]}
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-seidor-main flex flex-col gap-6 py-20 px-4 items-center justify-center relative w-full z-[2] mt-10 overflow-hidden">
        <div className="absolute inset-0 -top-[100] -right-[150] -z-[10]" >
          <img src="/img/haz/6.png" width={900} height={900} alt="" />
        </div>
        <h2 className="font-extrabold text-4xl md:text-[56px] text-white text-center leading-tight z-10">
          Empieza hoy mismo
        </h2>
        <p className="font-normal text-lg md:text-[20px] text-slate-300 text-center z-10 max-w-2xl">
          Transforma la forma en que tu equipo aprende y utiliza tecnología.
        </p>
        <div className="flex gap-4 items-center justify-center z-10 mt-6">
          <Button variant="info" size="lg">Comenzar ahora</Button>
          <Button variant="light" size="lg">Solicitar demo</Button>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="flex flex-col gap-8 items-center py-20 px-4 relative w-full z-[1]">
        <h2 className="font-bold text-3xl md:text-[36px] bg-clip-text bg-gradient-to-r from-[#66b6ff] to-[#0191ff] text-transparent text-center">
          Preguntas Frecuentes
        </h2>
        <div className="flex flex-col gap-4 max-w-[900px] w-full">
          <Accordion title="¿Qué es Skills?" variant="container">
            Skills es la plataforma de capacitación oficial de SEIDOR Analytics diseñada para empoderar a nuestros equipos.
          </Accordion>
          <Accordion title="¿Cómo puedo acceder a los cursos?" variant="container">
            Puedes acceder con tus credenciales corporativas de SEIDOR.
          </Accordion>
          <Accordion title="¿Tiene costo la plataforma?" variant="container">
            No, es un beneficio gratuito para todos los empleados de SEIDOR.
          </Accordion>
          <Accordion title="¿Qué tipos de cursos están disponibles?" variant="container">
            Cursos sobre SAP, IA, herramientas propias como Crestone y Daiana, y más.
          </Accordion>
          <Accordion title="¿Hay algún certificado al finalizar?" variant="container">
            Sí, recibirás un certificado oficial de SEIDOR Academy al completar cada ruta.
          </Accordion>
          <Accordion title="¿Puedo descargar el contenido?" variant="container">
            El contenido principal es en línea, pero puedes descargar los materiales de apoyo.
          </Accordion>
          <Accordion title="¿Qué habilidades puedo aprender aquí?" variant="container">
            Puedes aprender habilidades técnicas, blandas y certificaciones en herramientas de SEIDOR.
          </Accordion>
          <Accordion title="¿Cómo se evalúan los estudiantes?" variant="container">
            A través de quizzes, tareas prácticas y un examen final de certificación.
          </Accordion>
          <Accordion title="¿Hay soporte técnico disponible?" variant="container">
            Sí, contamos con un equipo de soporte técnico disponible 24/7.
          </Accordion>
        </div>
      </section>

      <Footer />
    </main>
  );
}

