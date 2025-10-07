package io.initialcapacity.web.models

data class Entity(val id: Int, val name: String)

val Entities = listOf(
    Entity(1, "Alice"),
    Entity(2, "Bob")
)
