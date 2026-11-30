'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Wheat, Clock, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

const stats = [
  { value: '2014', label: 'Re-established' },
  { value: 'Original', label: 'Recipe' },
  { value: 'Fresh', label: 'Everyday' },
  { value: 'Best', label: 'Price' },
]

const values = [
  {
    title: 'Quality Ingredients',
    description: 'We source only the finest organic flour, premium butter, and fresh local produce.',
    icon: Wheat,
  },
  {
    title: 'Traditional Methods',
    description: 'Time-honored techniques passed down through generations of master bakers.',
    icon: Clock,
  },
  {
    title: 'Made with Love',
    description: 'Every loaf and pastry is crafted with passion and attention to detail.',
    icon: Heart,
  },
]

export function AboutSection() {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section id="about" ref={sectionRef} className="py-16 sm:py-24 bg-card relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/5 rounded-full translate-x-1/3 translate-y-1/3" />

      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-10 sm:mb-16">
          <span
            className={cn(
              'inline-block text-primary font-medium mb-4 transition-all duration-700',
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            )}
          >
            Our Story
          </span>
          <h2
            className={cn(
              'font-serif text-4xl md:text-5xl font-bold text-foreground mb-6 transition-all duration-700 delay-100 text-balance',
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            )}
          >
            Crafting Memories
            <br />
            <span className="text-primary">One Loaf at a Time</span>
          </h2>
          <p
            className={cn(
              'text-muted-foreground text-lg max-w-2xl mx-auto transition-all duration-700 delay-200 text-pretty',
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            )}
          >
            What started as a small family kitchen has grown into a beloved neighborhood 
            bakery, but our commitment to quality and tradition remains unchanged.
          </p>
        </div>

        {/* Storefront photo */}
        <figure
          className={cn(
            'max-w-lg mx-auto mb-12 sm:mb-20 transition-all duration-700 delay-300',
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
          <div className="relative aspect-[451/499] overflow-hidden rounded-3xl border border-border shadow-xl">
            <Image
              src="/images/storefront.png"
              alt="The 2M Bakery storefront with its red-and-white banner, customers buying bread at the window"
              fill
              sizes="(min-width: 640px) 512px, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            Our bakery storefront, where neighbors drop by for fresh bread every day.
          </figcaption>
        </figure>

        {/* Stats */}
        <div
          className={cn(
            'grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 mb-12 sm:mb-20 transition-all duration-700 delay-300',
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className="text-center p-4 md:p-6 rounded-2xl bg-secondary/50 hover:bg-secondary transition-colors duration-300"
              style={{ transitionDelay: `${400 + index * 100}ms` }}
            >
              <div className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-primary mb-2">
                {stat.value}
              </div>
              <div className="text-muted-foreground text-sm">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Values */}
        <div className="grid md:grid-cols-3 gap-4 sm:gap-8">
          {values.map((value, index) => (
            <div
              key={value.title}
              className={cn(
                'group flex items-start gap-4 md:block p-5 sm:p-8 rounded-2xl bg-background border border-border hover:border-primary/30 hover:shadow-xl transition-all duration-500',
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              )}
              style={{ transitionDelay: `${600 + index * 150}ms` }}
            >
              <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center md:mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <value.icon className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground mb-1 sm:mb-3">
                  {value.title}
                </h3>
                <p className="text-muted-foreground text-pretty">{value.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
