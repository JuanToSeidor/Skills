import { courses } from '@/data/courses';
import { Button, Chip } from 'caralstable';
import { CourseCard } from '@/components/CourseCard';


export default function CursosPage() {

    const brands = [
        "Crestone", "Daiana", "Harbinger", "Cloudera",
    ] as const;

    return (
        <main className="w-full min-h-screen py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 gap-4 items-center">
                    <div  >
                        <img src="/img/Bner.png" style={{ maxHeight: 500 }} alt="" />
                    </div>
                    <div >
                        <Chip variant='success' label="Curso destacado" className='mb-[50px]' hasBorder />
                        <h1 className="text-6xl font-extrabold text-gray-900 tracking-tight mb-2">Master en Crestone</h1>
                        <p className="text-lg text-gray-600">Domina la herramienta desde cero hasta niveles avanzados.</p>
                        <Button variant='info' className='mt-5' iconName='chevronRigth' size='lg'>Inscribirse</Button>
                    </div>
                </div>
                <div className="mb-10">
                    <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-2">
                        Catálogo de Cursos
                    </h1>
                    <p className="text-lg text-gray-600">
                        Explora las opciones de formación disponibles y empieza a aprender.
                    </p>
                </div>


                <div className="flex gap-2 mb-6">
                    <Chip label="Todos" variant='alwayslight' iconName='filter' />
                    {brands.map((brand, idx) => (
                        <Chip key={idx} label={brand} variant='alwayslight' iconName={brand} />
                    ))}
                </div>


                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {courses.map((course, idx) => (
                        <CourseCard
                            key={idx}
                            title={course.title}
                            description={course.description}
                            badge={course.badge}
                            duration={course.duration}
                            lessons={course.lessons}
                            backgroundImage={course.backgroundImage}

                        />
                    ))}
                </div>
            </div>
        </main>
    );
}
