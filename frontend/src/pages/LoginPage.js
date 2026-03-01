import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Shield, User, Lock, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({
    username: '',
    password: '',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(loginForm.username, loginForm.password);

    if (result.success) {
      toast.success('Welcome to UrbanAI Command Center');
      navigate('/dashboard/commissioner');
    } else {
      setError(result.error);
      toast.error(result.error);
    }

    setLoading(false);
  };

  const handleDemoLogin = async (role) => {
    setLoading(true);
    setError('');

    const credentials = role === 'commissioner' 
      ? { username: 'commissioner', password: 'admin123' }
      : { username: 'grievance_head', password: 'dept123' };

    const result = await login(credentials.username, credentials.password);

    if (result.success) {
      toast.success(`Welcome, ${role === 'commissioner' ? 'Commissioner' : 'Department Head'}`);
      navigate('/dashboard/commissioner');
    } else {
      setError(result.error);
      toast.error(result.error);
    }

    setLoading(false);
  };

  return (
    <div 
      className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden"
      data-testid="login-page"
    >
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Badge */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500/10 border border-orange-500/20 rounded-full">
            <Sparkles className="w-4 h-4 text-orange-400" />
            <span className="text-sm text-orange-400 font-medium">Powered by Advanced AI & Machine Learning</span>
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-heading font-bold text-white mb-2">
            <span className="text-orange-400">Citizen</span> Assistance & <span className="text-teal-400">Urban</span> Platform
          </h1>
          <p className="text-slate-400">
            Transforming Governance Through Artificial Intelligence & Data Science
          </p>
        </div>

        {/* Login Card */}
        <Card className="bg-white/5 backdrop-blur-xl border-white/10">
          <CardContent className="pt-6">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-800/50 mb-6">
                <TabsTrigger value="login" className="data-[state=active]:bg-orange-500 data-[state=active]:text-white">
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="demo" className="data-[state=active]:bg-orange-500 data-[state=active]:text-white">
                  Demo Access
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-slate-300">
                      Username
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="username"
                        type="text"
                        placeholder="Enter username"
                        value={loginForm.username}
                        onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                        className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-orange-500 focus:ring-orange-500"
                        data-testid="username-input"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-slate-300">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter password"
                        value={loginForm.password}
                        onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                        className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-orange-500 focus:ring-orange-500"
                        data-testid="password-input"
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white h-11"
                    disabled={loading}
                    data-testid="login-btn"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="demo">
                <div className="space-y-4">
                  <p className="text-sm text-slate-400 text-center">
                    Access the full power of AI-driven analytics
                  </p>

                  <div className="space-y-3">
                    <Button
                      onClick={() => handleDemoLogin('commissioner')}
                      className="w-full h-auto py-4 bg-gradient-to-r from-orange-500/20 to-amber-500/20 hover:from-orange-500/30 hover:to-amber-500/30 border border-orange-500/30 text-left"
                      disabled={loading}
                      data-testid="demo-commissioner-btn"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                          <span className="text-white font-bold">C</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-white">Commissioner</p>
                          <p className="text-xs text-slate-400">Full access to all dashboards</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-orange-400" />
                      </div>
                    </Button>

                    <Button
                      onClick={() => handleDemoLogin('department')}
                      className="w-full h-auto py-4 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 text-left"
                      disabled={loading}
                      data-testid="demo-dept-btn"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                          <span className="text-white font-bold">D</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-white">Department Head</p>
                          <p className="text-xs text-slate-400">Access to Grievance dashboard</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </Button>
                  </div>

                  <div className="pt-4 border-t border-slate-700/50">
                    <p className="text-xs text-slate-500 text-center">
                      Demo credentials: commissioner / admin123
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-slate-500">
            UrbanAI Smart City Platform • Ahmedabad Municipal Corporation
          </p>
        </div>
      </div>
    </div>
  );
}
