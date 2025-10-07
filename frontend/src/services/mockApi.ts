// Mock API implementation for development/testing
// This simulates the Kotlin/Ktor backend responses

import type { ProcessingStatus, Entity, Relationship } from './api';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function mockUploadDocument(file: File): Promise<{ documentId: string }> {
  await delay(500);
  return { documentId: `doc_${Date.now()}` };
}

export async function mockGetProcessingStatus(
  documentId: string,
  currentProgress: number
): Promise<ProcessingStatus> {
  await delay(300);
  
  const progress = Math.min(currentProgress + 10, 100);
  const stage = progress < 100 ? 'ocr' : 'complete';
  
  return {
    documentId,
    status: progress < 100 ? 'processing' : 'completed',
    progress,
    stage,
    message: progress < 100 ? 'Processing PDF with MinerU OCR...' : 'OCR complete',
  };
}

export async function mockGetDocumentMarkdown(filename: string): Promise<{ markdown: string }> {
  await delay(500);
  
  return {
    markdown: `# ${filename.replace('.pdf', '')}

## Introduction to Machine Learning

Machine learning is a subset of **artificial intelligence** that focuses on building systems that can learn from and make decisions based on data.

### Key Concepts

#### Supervised Learning
Supervised learning involves training a model on labeled data. The model learns to map inputs to outputs based on example input-output pairs.

- **Classification**: Predicting categorical labels
- **Regression**: Predicting continuous values

#### Unsupervised Learning
Unsupervised learning works with unlabeled data to find hidden patterns or intrinsic structures.

- **Clustering**: Grouping similar data points
- **Dimensionality Reduction**: Reducing the number of features

#### Deep Learning
Deep learning uses neural networks with multiple layers to model complex patterns in data. Popular architectures include:

1. **Convolutional Neural Networks (CNNs)** - Used for image processing
2. **Recurrent Neural Networks (RNNs)** - Used for sequential data
3. **Transformers** - Used for natural language processing

### Applications

Machine learning has numerous applications across various domains:

- **Computer Vision**: Image recognition, object detection
- **Natural Language Processing**: Text classification, machine translation
- **Recommendation Systems**: Content personalization
- **Autonomous Vehicles**: Self-driving cars

### Frameworks and Tools

Popular machine learning frameworks include:

- **TensorFlow**: Developed by Google
- **PyTorch**: Developed by Meta
- **Scikit-learn**: Python library for classical ML algorithms

## Conclusion

Machine learning continues to evolve and transform industries, with ongoing research in areas like reinforcement learning, transfer learning, and federated learning.`
  };
}

export async function mockExtractEntities(documentId: string): Promise<{ jobId: string }> {
  await delay(300);
  return { jobId: `job_${Date.now()}` };
}

export async function mockGetExtractionStatus(
  documentId: string,
  currentProgress: number
): Promise<ProcessingStatus> {
  await delay(200);
  
  const progress = Math.min(currentProgress + 15, 100);
  const stage = progress < 100 ? 'extraction' : 'complete';
  
  return {
    documentId,
    status: progress < 100 ? 'processing' : 'completed',
    progress,
    stage,
    message: progress < 100 ? 'Extracting entities and relationships...' : 'Extraction complete',
  };
}

export async function mockGetEntities(documentId: string): Promise<Entity[]> {
  await delay(500);
  
  return [
    { id: '1', label: 'Machine Learning', type: 'concept', documentId },
    { id: '2', label: 'Artificial Intelligence', type: 'concept', documentId },
    { id: '3', label: 'Supervised Learning', type: 'technique', documentId },
    { id: '4', label: 'Unsupervised Learning', type: 'technique', documentId },
    { id: '5', label: 'Deep Learning', type: 'technique', documentId },
    { id: '6', label: 'Neural Networks', type: 'technology', documentId },
    { id: '7', label: 'CNNs', type: 'architecture', documentId },
    { id: '8', label: 'RNNs', type: 'architecture', documentId },
    { id: '9', label: 'Transformers', type: 'architecture', documentId },
    { id: '10', label: 'Classification', type: 'method', documentId },
    { id: '11', label: 'Regression', type: 'method', documentId },
    { id: '12', label: 'Clustering', type: 'method', documentId },
    { id: '13', label: 'TensorFlow', type: 'framework', documentId },
    { id: '14', label: 'PyTorch', type: 'framework', documentId },
    { id: '15', label: 'Computer Vision', type: 'application', documentId },
    { id: '16', label: 'NLP', type: 'application', documentId },
  ];
}

export async function mockGetRelationships(documentId: string): Promise<Relationship[]> {
  await delay(500);
  
  return [
    { id: 'r1', source: '1', target: '2', label: 'subset of', documentId },
    { id: 'r2', source: '3', target: '1', label: 'type of', documentId },
    { id: 'r3', source: '4', target: '1', label: 'type of', documentId },
    { id: 'r4', source: '5', target: '1', label: 'type of', documentId },
    { id: 'r5', source: '5', target: '6', label: 'uses', documentId },
    { id: 'r6', source: '7', target: '5', label: 'architecture of', documentId },
    { id: 'r7', source: '8', target: '5', label: 'architecture of', documentId },
    { id: 'r8', source: '9', target: '5', label: 'architecture of', documentId },
    { id: 'r9', source: '10', target: '3', label: 'technique in', documentId },
    { id: 'r10', source: '11', target: '3', label: 'technique in', documentId },
    { id: 'r11', source: '12', target: '4', label: 'technique in', documentId },
    { id: 'r12', source: '13', target: '1', label: 'framework for', documentId },
    { id: 'r13', source: '14', target: '1', label: 'framework for', documentId },
    { id: 'r14', source: '15', target: '1', label: 'application of', documentId },
    { id: 'r15', source: '16', target: '1', label: 'application of', documentId },
    { id: 'r16', source: '7', target: '15', label: 'used in', documentId },
    { id: 'r17', source: '9', target: '16', label: 'used in', documentId },
  ];
}
