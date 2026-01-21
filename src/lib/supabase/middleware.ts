import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // createServerClient for middleware
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        request.cookies.set(name, value)
                    )

                    supabaseResponse = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })

                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, {
                            ...options,
                            sameSite: 'none',
                            secure: true,
                        })
                    )
                },
            },
        }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser(). A simple mistake could make it very hard to debug
    // issues with users being randomly logged out.

    const {
        data: { user },
    } = await supabase.auth.getUser()

    const path = request.nextUrl.pathname

    // Teacher Protected Routes
    if (path.startsWith('/teacher') && !path.startsWith('/teacher/login')) {
        // if (!user) {
        //     return NextResponse.redirect(new URL('/teacher/login', request.url))
        // }
        // Ideally check if user is a teacher here via DB query or metadata
    }

    // Student Protected Routes
    // Note: For students using PIN flow, we might need a custom cookie or
    // if we sign them in as anonymous 'auth' users. 
    // For now, let's assume valid session = access.
    if (path.startsWith('/student') && !path.startsWith('/student/login')) {
        // Check for student session (might be stored in cookie from custom login)
        // For this prototype, if we use Supabase Auth for students (anonymous?), we check user.
        // If we use custom cookie 'student_session', check that.
        const studentSession = request.cookies.get('student_session')
        if (!studentSession && !user) {
            return NextResponse.redirect(new URL('/student/login', request.url))
        }
    }

    // Auth pages redirect if logged in
    if (path === '/teacher/login' && user) {
        return NextResponse.redirect(new URL('/teacher/dashboard', request.url))
    }

    return supabaseResponse
}
