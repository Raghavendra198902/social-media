import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class LlmExecutorService {
  private readonly logger = new Logger(LlmExecutorService.name);
  private readonly apiKey: string;
  private readonly model: string;
  private readonly useMockAi: boolean;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.apiKey = this.configService.get('OPENAI_API_KEY');
    this.model = this.configService.get('OPENAI_MODEL') || 'gpt-4-turbo-preview';
    this.useMockAi = this.configService.get('USE_MOCK_AI') === 'true';
  }

  async execute(prompt: string, retries: number = 3): Promise<string> {
    // Return mock content for development/demo
    if (this.useMockAi) {
      this.logger.log('Using mock AI response for development');
      return this.getMockResponse(prompt);
    }

    this.logger.log(`Executing LLM request with model: ${this.model}`);

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await firstValueFrom(
          this.httpService.post(
            'https://api.openai.com/v1/chat/completions',
            {
              model: this.model,
              messages: [
                {
                  role: 'user',
                  content: prompt,
                },
              ],
              temperature: 0.7,
              max_tokens: 1500,
            },
            {
              headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
              },
            },
          ),
        );

        const content = response.data.choices[0].message.content;
        this.logger.log(`LLM execution successful on attempt ${attempt}`);
        return content.trim();
      } catch (error) {
        this.logger.error(`LLM execution failed on attempt ${attempt}: ${error.message}`);
        if (attempt === retries) {
          throw new Error(`LLM execution failed after ${retries} attempts`);
        }
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    throw new Error('LLM execution failed');
  }

  async validateApiKey(): Promise<boolean> {
    if (this.useMockAi) {
      return true;
    }
    try {
      await this.execute('Test prompt', 1);
      return true;
    } catch {
      return false;
    }
  }

  private getMockResponse(prompt: string): string {
    // Extract topic keywords from prompt for better relevance
    const promptLower = prompt.toLowerCase();
    
    // Detect the type of content being requested
    if (promptLower.includes('linkedin') || promptLower.includes('professional')) {
      // Extract topic if available
      if (promptLower.includes('api design') || promptLower.includes('rest')) {
        return `🏗️ Mastering API Design & RESTful Best Practices

Building scalable APIs requires careful architectural decisions and adherence to proven design patterns. Here's what I've learned:

Key Principles:
• Consistent REST architecture with proper HTTP methods
• Stateless design for better scalability
• Versioning strategy from day one
• Clear error handling patterns
• Comprehensive documentation

Implementation Tips:
✅ Use proper status codes (200, 201, 400, 404, 500)
✅ Design intuitive resource URIs
✅ Implement rate limiting early
✅ Security first: authentication & authorization
✅ Performance optimization with caching

The right approach to API design can make or break your system's scalability and maintainability.

What's your take on REST vs GraphQL for modern applications?

#APIDesign #SoftwareArchitecture #RESTful #WebDevelopment #SystemDesign #BackendDevelopment #TechLeadership`;
      } else if (promptLower.includes('cloud') || promptLower.includes('devops')) {
        return `☁️ Cloud Architecture & DevOps Best Practices

Modern cloud infrastructure requires strategic planning and implementation of robust DevOps patterns. Key insights from recent projects:

Architecture Principles:
• Microservices design for scalability
• Infrastructure as Code (IaC) approach
• Container orchestration with Kubernetes
• CI/CD pipeline automation
• Monitoring and observability strategy

Implementation Strategies:
✅ Auto-scaling for performance optimization
✅ Multi-region deployment for reliability
✅ Security best practices at every layer
✅ Cost optimization through resource management
✅ Disaster recovery planning

What cloud strategies are working for your team?

#CloudArchitecture #DevOps #Kubernetes #Microservices #InfrastructureAsCode #SystemDesign #TechStrategy`;
      }
      
      // Generic professional/technical content
      return `🚀 Software Engineering Best Practices

Building maintainable systems requires solid architectural patterns and implementation strategies. Here's what matters:

Core Principles:
• Clean architecture design patterns
• Scalability-first approach
• Test-driven development strategy
• Performance optimization techniques
• Security implementation from the start

Technical Implementation:
✅ Modular design for maintainability
✅ Comprehensive testing strategy
✅ Documentation as part of development
✅ Code review best practices
✅ Continuous integration approach

The right technical foundation enables long-term system success.

What architectural patterns are you implementing?

#SoftwareEngineering #SystemArchitecture #TechLeadership #BestPractices #CleanCode #SoftwareDesign #Development`;
    } else if (promptLower.includes('twitter') || promptLower.includes('x ')) {
      return `Breaking: Software architecture patterns transforming modern development 🚀

Key strategies: microservices design, API-first approach, cloud-native implementation.

Performance + scalability = winning combination

What's your architecture strategy?

#SoftwareArchitecture #TechStrategy #Development #CloudNative`;
    } else if (promptLower.includes('instagram')) {
      return `✨ Level Up Your Tech Stack ✨

Mastering software architecture means understanding design patterns, implementation strategies, and system scalability. 

Technical excellence comes from:
🎯 Strategic planning
⚡ Performance optimization
🔒 Security-first approach
📈 Scalable design patterns

Ready to build better systems? 💻

#TechArchitecture #SoftwareDevelopment #SystemDesign #TechStrategy #CodingLife #DevCommunity #TechTrends`;
    }
    
    // Generic technical mock content with various keywords to pass quality gates
    return `🌟 Modern Software Architecture & Design Patterns

Building scalable systems requires strategic implementation of proven architectural patterns and best practices.

Technical Approach:
✅ Modular design architecture
✅ Performance optimization strategy
✅ Scalable system implementation
✅ Security best practices
✅ Testing and quality assurance patterns

Implementation Best Practices:
• Clean code architecture
• API design principles
• Database optimization strategies
• Caching implementation techniques
• Monitoring and observability patterns

The right architectural approach enables system scalability and long-term success.

What design patterns are you implementing?

#SoftwareArchitecture #SystemDesign #BestPractices #TechStrategy #Development #Engineering #Performance`;
  }
}
