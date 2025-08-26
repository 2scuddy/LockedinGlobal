import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Target, 
  Users, 
  Trophy, 
  Calendar,
  GitBranch,
  Heart,
  Zap,
  Shield,
  ArrowRight,
  Star,
  CheckCircle,
  BarChart3,
  Globe
} from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 overflow-x-hidden">
      {/* Enhanced Header with Better Visual Hierarchy */}
      <header className="relative border-b bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80 z-50">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-blue-600/5" />
        <div className="container relative flex h-20 items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Target className="h-9 w-9 text-primary" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
            </div>
            <div>
              <span className="text-2xl font-heading font-bold gradient-text">
                Community Goals
              </span>
              <p className="text-xs text-muted-foreground hidden sm:block">Achieve Together</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="secondary" className="hidden md:inline-flex px-3 py-1 font-medium">
              <Star className="w-3 h-3 mr-1" />
              Open Source
            </Badge>
            <Button variant="ghost" className="font-medium" asChild>
              <Link href="/auth/login">Sign In</Link>
            </Button>
            <Button className="font-medium shadow-lg hover:shadow-xl transition-all duration-300" asChild>
              <Link href="/auth/register">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Enhanced Hero Section with Modern Design */}
      <section className="relative container py-20 md:py-32">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        </div>
        
        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
            <CheckCircle className="w-4 h-4" />
            Join 1,200+ users achieving their goals
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold tracking-tight mb-8 leading-[1.1]">
            Achieve Your Goals{' '}
            <span className="relative">
              <span className="gradient-text">Together</span>
              <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-primary to-blue-600 rounded-full opacity-30" />
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto leading-relaxed">
            Join accountability groups, track progress with beautiful visualizations, 
            and achieve your personal goals through community support and gamification.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
            <Button size="lg" className="text-lg px-8 py-4 shadow-2xl hover:shadow-3xl transition-all duration-300 group" asChild>
              <Link href="/auth/register">
                Start Your Journey
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 py-4 border-2 hover:bg-primary/5" asChild>
              <Link href="/demo">
                <BarChart3 className="mr-2 h-5 w-5" />
                View Demo
              </Link>
            </Button>
          </div>
          
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              Free forever
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-blue-500" />
              Open source
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-500" />
              No credit card
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Features Grid with Modern Cards */}
      <section className="container py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium mb-6">
            <Zap className="w-4 h-4" />
            Everything you need
          </div>
          <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6 tracking-tight">
            Built for Success
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            From goal frameworks to habit tracking, we provide all the tools 
            and community support you need to achieve your ambitions.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Users className="h-7 w-7 text-blue-600" />
              </div>
              <CardTitle className="text-xl font-bold">Accountability Groups</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Join small groups of 3-10 members with similar goals and location preferences for maximum support.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-green-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Target className="h-7 w-7 text-green-600" />
              </div>
              <CardTitle className="text-xl font-bold">Multiple Frameworks</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                SMART goals, OKRs, Atomic Habits, 90-day sprints, and milestone-based tracking systems.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-yellow-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Trophy className="h-7 w-7 text-yellow-600" />
              </div>
              <CardTitle className="text-xl font-bold">Gamification System</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Earn points, unlock badges, and compete with groups through engaging challenges and leaderboards.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Calendar className="h-7 w-7 text-purple-600" />
              </div>
              <CardTitle className="text-xl font-bold">Progress Visualization</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Beautiful habit heat maps, progress bars, and streak tracking inspired by GitHub contributions.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-red-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Heart className="h-7 w-7 text-red-600" />
              </div>
              <CardTitle className="text-xl font-bold">Real Connections</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Discord integration and local meetup coordination for building authentic relationships.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="group relative overflow-hidden border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Shield className="h-7 w-7 text-indigo-600" />
              </div>
              <CardTitle className="text-xl font-bold">Season-Based Commitment</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                90-day focused sprints with group stability and strategic reshuffling opportunities.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Enhanced Social Proof Section */}
      <section className="container py-20">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-blue-600/5 rounded-3xl" />
          <div className="relative p-12 md:p-16 text-center">
            <h3 className="text-2xl md:text-3xl font-heading font-bold mb-8">
              Join Thousands Achieving Their Goals
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">1,200+</div>
                <div className="text-sm text-muted-foreground">Active Users</div>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">85%</div>
                <div className="text-sm text-muted-foreground">Success Rate</div>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">2.5k+</div>
                <div className="text-sm text-muted-foreground">Goals Completed</div>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">150+</div>
                <div className="text-sm text-muted-foreground">Active Groups</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Open Source CTA */}
      <section className="container py-20">
        <Card className="relative overflow-hidden border-2">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-blue-600/5 to-purple-600/10" />
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary/20 to-transparent rounded-full blur-3xl" />
          <CardContent className="relative p-12 md:p-16 text-center">
            <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <GitBranch className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-2xl md:text-4xl font-heading font-bold mb-6">
              Built by the Community, for the Community
            </h3>
            <p className="text-lg text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              Community Goals is completely open source. Contribute features, vote on roadmap priorities, 
              and help shape the future of accountability platforms.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" size="lg" className="border-2 hover:bg-primary/5" asChild>
                <Link href="https://github.com/community-goals" target="_blank">
                  <GitBranch className="mr-2 h-5 w-5" />
                  View on GitHub
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="border-2 hover:bg-primary/5" asChild>
                <Link href="/contribute">
                  <Zap className="mr-2 h-5 w-5" />
                  Start Contributing
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Enhanced Footer */}
      <footer className="relative border-t bg-background/95 backdrop-blur">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-blue-600/5" />
        <div className="container relative py-12">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Target className="h-8 w-8 text-primary" />
                <span className="text-xl font-heading font-bold">Community Goals</span>
              </div>
              <p className="text-muted-foreground mb-4">
                Achieve your goals through community accountability and support.
              </p>
              <div className="flex space-x-4">
                <Button variant="ghost" size="sm">
                  <Globe className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <div className="space-y-3 text-sm">
                <Link href="/features" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Features
                </Link>
                <Link href="/pricing" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Pricing
                </Link>
                <Link href="/roadmap" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Roadmap
                </Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Community</h4>
              <div className="space-y-3 text-sm">
                <Link href="/discord" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Discord
                </Link>
                <Link href="/contribute" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Contribute
                </Link>
                <Link href="/blog" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Blog
                </Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <div className="space-y-3 text-sm">
                <Link href="/docs" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Documentation
                </Link>
                <Link href="/support" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Help Center
                </Link>
                <Link href="/contact" className="block text-muted-foreground hover:text-foreground transition-colors">
                  Contact
                </Link>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="text-sm text-muted-foreground">
                © 2024 Community Goals. Open source under MIT License.
              </div>
              <div className="flex space-x-6 text-sm">
                <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
                  Privacy
                </Link>
                <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                  Terms
                </Link>
                <Link href="/cookies" className="text-muted-foreground hover:text-foreground transition-colors">
                  Cookies
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}