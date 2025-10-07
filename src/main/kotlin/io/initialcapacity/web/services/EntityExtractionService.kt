package io.initialcapacity.web.services

import kotlinx.coroutines.*
import java.util.*

object EntityExtractionService {

    fun extractEntities(documentId: UUID, markdown: String) {
        CoroutineScope(Dispatchers.IO).launch {
            // Call OpenAI or local LLM to extract entities
            println("Extracted entities for $documentId from markdown")
        }
    }
}
