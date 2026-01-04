import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContentTemplate } from './content-template.entity';
import { CreateTemplateDto, UpdateTemplateDto } from './dto/template.dto';

@Injectable()
export class TemplatesService {
  private readonly logger = new Logger(TemplatesService.name);

  constructor(
    @InjectRepository(ContentTemplate)
    private readonly templateRepository: Repository<ContentTemplate>,
  ) {}

  async onModuleInit() {
    await this.seedSystemTemplates();
  }

  async createTemplate(
    userId: string,
    createDto: CreateTemplateDto,
  ): Promise<ContentTemplate> {
    const template = this.templateRepository.create({
      ...createDto,
      userId,
      isSystem: false,
      usageCount: 0,
    });

    return this.templateRepository.save(template);
  }

  async getTemplates(userId: string): Promise<ContentTemplate[]> {
    return this.templateRepository.find({
      where: [{ userId }, { isSystem: true }],
      order: { createdAt: 'DESC' },
    });
  }

  async getTemplate(id: string, userId: string): Promise<ContentTemplate> {
    const template = await this.templateRepository.findOne({
      where: [
        { id, userId },
        { id, isSystem: true },
      ],
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    return template;
  }

  async updateTemplate(
    id: string,
    userId: string,
    updateDto: UpdateTemplateDto,
  ): Promise<ContentTemplate> {
    const template = await this.templateRepository.findOne({
      where: { id, userId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    if (template.isSystem) {
      throw new Error('Cannot update system templates');
    }

    Object.assign(template, updateDto);
    return this.templateRepository.save(template);
  }

  async deleteTemplate(id: string, userId: string): Promise<void> {
    const template = await this.templateRepository.findOne({
      where: { id, userId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    if (template.isSystem) {
      throw new Error('Cannot delete system templates');
    }

    await this.templateRepository.delete(id);
  }

  async renderTemplate(
    templateId: string,
    variables: Record<string, any>,
    userId: string,
  ): Promise<string> {
    const template = await this.getTemplate(templateId, userId);

    // Increment usage count
    template.usageCount += 1;
    await this.templateRepository.save(template);

    // Replace variables in template
    let rendered = template.template;

    for (const [key, value] of Object.entries(variables)) {
      const placeholder = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(placeholder, String(value));
    }

    // Remove unused placeholders
    rendered = rendered.replace(/{{[^}]+}}/g, '');

    return rendered;
  }

  async getTemplatesByCategory(category: string): Promise<ContentTemplate[]> {
    return this.templateRepository.find({
      where: { category, isActive: true },
    });
  }

  async getPopularTemplates(limit: number = 10): Promise<ContentTemplate[]> {
    return this.templateRepository.find({
      where: { isActive: true },
      order: { usageCount: 'DESC' },
      take: limit,
    });
  }

  private async seedSystemTemplates() {
    const existingCount = await this.templateRepository.count({
      where: { isSystem: true },
    });

    if (existingCount > 0) {
      this.logger.log('System templates already seeded');
      return;
    }

    const systemTemplates = [
      {
        name: 'Product Announcement',
        description: 'Announce a new product or feature launch',
        category: 'announcement',
        template: `🚀 Exciting news! We're thrilled to announce {{productName}}!

{{description}}

Key features:
{{features}}

{{cta}}

#ProductLaunch #Innovation #TechNews`,
        platforms: ['linkedin', 'x', 'instagram'],
        variables: {
          productName: 'Name of the product',
          description: 'Brief description',
          features: 'List of features',
          cta: 'Call to action',
        },
        exampleOutput: '🚀 Exciting news! We\'re thrilled to announce CloudSync Pro!...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Tip of the Day',
        description: 'Share a helpful tip or insight',
        category: 'educational',
        template: `💡 {{tipType}} Tip of the Day:

{{tipContent}}

Why it matters:
{{benefit}}

Have you tried this? Let us know in the comments! 👇

#TipOfTheDay #{{hashtag}}`,
        platforms: ['linkedin', 'x', 'instagram'],
        variables: {
          tipType: 'Type of tip (Dev, Marketing, etc.)',
          tipContent: 'The actual tip',
          benefit: 'Why this tip is useful',
          hashtag: 'Relevant hashtag',
        },
        exampleOutput: '💡 Dev Tip of the Day: Always use environment variables...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Question Engagement',
        description: 'Ask a question to boost engagement',
        category: 'engagement',
        template: `❓ Quick question for you:

{{question}}

A) {{optionA}}
B) {{optionB}}
C) {{optionC}}

Drop your answer in the comments! 💬

#Community #{{topic}}`,
        platforms: ['linkedin', 'x', 'instagram'],
        variables: {
          question: 'The question to ask',
          optionA: 'First option',
          optionB: 'Second option',
          optionC: 'Third option',
          topic: 'Topic hashtag',
        },
        exampleOutput: '❓ Quick question for you: What\'s your favorite programming language?...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Behind the Scenes',
        description: 'Share a behind-the-scenes look',
        category: 'storytelling',
        template: `🎬 Behind the Scenes at {{companyName}}

{{story}}

What we learned:
{{lesson}}

{{cta}}

#BehindTheScenes #{{industry}}`,
        platforms: ['linkedin', 'instagram'],
        variables: {
          companyName: 'Your company name',
          story: 'The behind-the-scenes story',
          lesson: 'Key takeaway or lesson',
          cta: 'Call to action',
          industry: 'Your industry',
        },
        exampleOutput: '🎬 Behind the Scenes at TechCorp: Today we...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Milestone Celebration',
        description: 'Celebrate reaching a milestone',
        category: 'celebration',
        template: `🎉 We did it! {{milestone}}

{{thankYou}}

This wouldn't be possible without:
{{acknowledgments}}

Here's to the next chapter! 🚀

#Milestone #{{achievement}}`,
        platforms: ['linkedin', 'x', 'instagram'],
        variables: {
          milestone: 'The milestone achieved',
          thankYou: 'Thank you message',
          acknowledgments: 'People or groups to thank',
          achievement: 'Achievement hashtag',
        },
        exampleOutput: '🎉 We did it! 10,000 customers!',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'How-To Guide',
        description: 'Share a step-by-step guide',
        category: 'educational',
        template: `📚 How to {{title}}:

Step 1: {{step1}}
Step 2: {{step2}}
Step 3: {{step3}}

Pro tip: {{proTip}}

{{cta}}

#HowTo #{{topic}} #Tutorial`,
        platforms: ['linkedin', 'x'],
        variables: {
          title: 'What to teach',
          step1: 'First step',
          step2: 'Second step',
          step3: 'Third step',
          proTip: 'Professional tip',
          cta: 'Call to action',
          topic: 'Topic hashtag',
        },
        exampleOutput: '📚 How to Deploy Kubernetes Clusters...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Industry Insights',
        description: 'Share insights about your industry',
        category: 'thought-leadership',
        template: `🔍 {{industry}} Insights:

{{insight}}

What this means:
{{implications}}

{{prediction}}

What are your thoughts? 💭

#{{industry}} #Insights #TrendAnalysis`,
        platforms: ['linkedin', 'x'],
        variables: {
          industry: 'Your industry',
          insight: 'The key insight',
          implications: 'What it means',
          prediction: 'Future prediction',
        },
        exampleOutput: '🔍 Tech Industry Insights: AI adoption is accelerating...',
        isActive: true,
        isSystem: true,
      },
      {
        name: 'Quote of the Day',
        description: 'Share an inspirational quote',
        category: 'inspiration',
        template: `💬 "{{quote}}"

— {{author}}

{{reflection}}

#QuoteOfTheDay #Inspiration #Motivation`,
        platforms: ['linkedin', 'x', 'instagram'],
        variables: {
          quote: 'The inspirational quote',
          author: 'Quote author',
          reflection: 'Your reflection on the quote',
        },
        exampleOutput: '💬 "The only way to do great work is to love what you do."',
        isActive: true,
        isSystem: true,
      },
    ];

    for (const templateData of systemTemplates) {
      const template = this.templateRepository.create({
        ...templateData,
        userId: null,
        usageCount: 0,
      });
      await this.templateRepository.save(template);
    }

    this.logger.log(`Seeded ${systemTemplates.length} system templates`);
  }
}
