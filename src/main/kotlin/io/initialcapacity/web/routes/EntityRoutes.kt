package io.initialcapacity.web.routes

import io.ktor.server.routing.*
import io.ktor.server.application.*
import io.ktor.server.response.*

fun Routing.entityRoutes() {
    route("/entities") {
        get {
            call.respondText("Entities endpoint")
        }
    }
}
