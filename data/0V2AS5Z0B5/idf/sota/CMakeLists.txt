# ESP-IDF component of the firmware.
set(CORE ${CMAKE_CURRENT_LIST_DIR}/../..)
set(DATA ${CORE}/..)
set(SRC ${DATA}/esp8266/src)
set(GEN ${CMAKE_BINARY_DIR}/sota_gen)
set(LFS ${CORE}/lib/littlefs)
file(MAKE_DIRECTORY ${GEN})

include(${CORE}/port/parts.cmake)
set(KIT "")
if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    find_package(Python3 REQUIRED COMPONENTS Interpreter)
    execute_process(COMMAND ${Python3_EXECUTABLE} ${DATA}/esp8266/tools/board_flags.py --kit ${CMAKE_SOURCE_DIR}
                    OUTPUT_VARIABLE KIT ERROR_VARIABLE KIT_ERR RESULT_VARIABLE KIT_RC)
    if(NOT KIT_RC EQUAL 0)
        message(FATAL_ERROR "the parts of the board (kit in board.sa) are not valid: ${KIT_ERR}")
    endif()
endif()
if(SOTA_KIT_WITH)
    string(REPLACE "," ";" KIT_WITH "${SOTA_KIT_WITH}")
    foreach(k ${KIT_WITH})
        if(NOT k IN_LIST KIT)
            list(APPEND KIT ${k})
        endif()
    endforeach()
    message(STATUS "transition build: parts added to those of the board: ${SOTA_KIT_WITH}")
endif()
set(PART_SRCS "")
set(KIT_DEFS "")
foreach(k ${KIT})
    list(APPEND KIT_DEFS "SOTA_KIT_${k}")
endforeach()
foreach(p ${PARTS})
    string(REPLACE ":" ";" kv ${p})
    list(GET kv 0 name)
    list(GET kv 1 dir)
    if(name IN_LIST KIT)
        list(APPEND PART_SRCS ${DATA}/${dir}/${name}.c)
    endif()
endforeach()

idf_component_register(
    SRCS ${SRC}/sota.cpp ${SRC}/dna.cpp ${SRC}/link.cpp ${SRC}/net.cpp ${SRC}/start.cpp ${SRC}/store.cpp ${SRC}/dbg.cpp ${SRC}/uart.cpp
         ${SRC}/pull.c ${SRC}/lists.c
         ${DATA}/core/block.c ${DATA}/core/disp.c ${DATA}/core/auth.c ${DATA}/core/sha256.c ${DATA}/core/rec.c
         ${CORE}/port/port.cpp ${CORE}/port/port_wifi.cpp ${CORE}/port/port_net.cpp ${CORE}/port/port_tls.cpp ${CORE}/port/rtos.cpp
         ${CORE}/port/sysinfo.cpp
         ${CORE}/port/fw_esp32.cpp ${CORE}/port/classes.c
         ${CORE}/port/journal.c ${CORE}/port/docsel.c ${CORE}/port/files.c ${LFS}/lfs.c ${LFS}/lfs_util.c
         ${PART_SRCS}
    INCLUDE_DIRS ${CORE}/port ${SRC} ${DATA}/core ${GEN} ${LFS}
    LDFRAGMENTS linker.lf
    REQUIRES esp_adc esp_driver_spi esp_driver_gptimer esp_driver_gpio esp_driver_ledc esp_driver_uart esp_wifi esp_netif esp_event esp_timer nvs_flash spi_flash
             esp_partition lwip app_update bootloader_support esp-tls mbedtls)

foreach(p ${PARTS})
    string(REPLACE ":" ";" kv ${p})
    list(GET kv 0 name)
    list(GET kv 1 dir)
    if(name IN_LIST KIT)
        set_source_files_properties(${DATA}/${dir}/${name}.c PROPERTIES COMPILE_DEFINITIONS "sota_plug=sota_cls_${name}")
    endif()
endforeach()
set_source_files_properties(${CORE}/port/classes.c PROPERTIES COMPILE_DEFINITIONS "${KIT_DEFS}")

set(SHARED_CXX ${SRC}/sota.cpp ${SRC}/dna.cpp ${SRC}/link.cpp ${SRC}/net.cpp ${SRC}/start.cpp ${SRC}/store.cpp ${SRC}/dbg.cpp ${SRC}/uart.cpp)
set(SHARED_C ${CORE}/port/journal.c ${SRC}/pull.c ${SRC}/lists.c ${DATA}/core/block.c ${DATA}/core/disp.c ${DATA}/core/auth.c ${DATA}/core/sha256.c ${DATA}/core/rec.c ${PART_SRCS})
set_source_files_properties(${SHARED_CXX} PROPERTIES COMPILE_OPTIONS "-Wno-error=format;-Wno-error=missing-field-initializers;-Wno-error=format-truncation;-Wno-error=restrict;-Wno-error=volatile;-Wno-error=use-after-free")
set_source_files_properties(${SHARED_C} PROPERTIES COMPILE_OPTIONS "-Wno-error=format;-Wno-error=missing-field-initializers;-Wno-error=format-truncation")

set_source_files_properties(${LFS}/lfs.c ${LFS}/lfs_util.c ${CORE}/port/files.c PROPERTIES COMPILE_DEFINITIONS "LFS_NO_MALLOC;LFS_NO_DEBUG;LFS_NO_WARN;LFS_NO_ERROR;LFS_NO_ASSERT")
set_source_files_properties(${LFS}/lfs.c ${LFS}/lfs_util.c PROPERTIES COMPILE_OPTIONS "-Wno-error;-Os")
set_source_files_properties(${CORE}/port/files.c ${CORE}/port/docsel.c PROPERTIES COMPILE_OPTIONS "-Os")
if(CONFIG_IDF_TARGET_ESP32C3)
    set_property(SOURCE ${SRC}/dna.cpp ${DATA}/core/auth.c ${CORE}/port/sysinfo.cpp APPEND PROPERTY COMPILE_OPTIONS "-Os")
endif()

find_package(Python3 REQUIRED COMPONENTS Interpreter)
execute_process(COMMAND ${Python3_EXECUTABLE} ${DATA}/esp8266/tools/board_flags.py --cmake ${CMAKE_SOURCE_DIR} ${GEN} ${IDF_TARGET}
                OUTPUT_VARIABLE BOARD_FLAGS RESULT_VARIABLE BOARD_RC)
if(NOT BOARD_RC EQUAL 0)
    message(FATAL_ERROR "cannot read the board description ${CMAKE_SOURCE_DIR}/board.sa")
endif()
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${CMAKE_SOURCE_DIR}/board.sa)
target_compile_definitions(${COMPONENT_LIB} PRIVATE ESP32 hmac_sha256=sota_hmac_sha256 ${BOARD_FLAGS})
target_compile_definitions(${COMPONENT_LIB} PRIVATE SOTA_PORT_PARTS="part_logic.h" SOTA_PORT_LAY="lay_logic.h" SOTA_PORT_ANSWER="answer_logic.h"
                           SOTA_PORT_CONN="files_conn.h" SOTA_PORT_SERVE="files_srv.h" SOTA_PORT_FILES="files.h"
                           SOTA_PORT_OWN="own_node.h"
                           SOTA_PORT_UPDATE="update_node.h")
if(CONFIG_SOTA_TLS)
    target_compile_definitions(${COMPONENT_LIB} PRIVATE PL_TLS=1)
endif()
target_compile_definitions(${COMPONENT_LIB} PRIVATE SD_MAX_REC=128)
if(CONFIG_APP_REPRODUCIBLE_BUILD)
    get_filename_component(DATA_REAL ${DATA} REALPATH)
    get_filename_component(DATA_ABS ${DATA} ABSOLUTE)
    target_compile_options(${COMPONENT_LIB} PUBLIC "-ffile-prefix-map=${DATA_ABS}=/SOTA" "-ffile-prefix-map=${DATA_REAL}=/SOTA")
endif()
if(SOTA_VERSION)
    target_compile_definitions(${COMPONENT_LIB} PRIVATE SOTA_VERSION="${SOTA_VERSION}")
endif()
file(STRINGS ${CMAKE_SOURCE_DIR}/main/main.c SOTA_BOARD_LINE REGEX "sota_board\\[\\][ ]*=[ ]*\"[a-z][a-z0-9]*\"")
string(REGEX REPLACE ".*sota_board\\[\\][ ]*=[ ]*\"([a-z][a-z0-9]*)\".*" "\\1" SOTA_BOARD_ID "${SOTA_BOARD_LINE}")
if(NOT SOTA_BOARD_ID OR SOTA_BOARD_ID STREQUAL SOTA_BOARD_LINE)
    message(FATAL_ERROR "${CMAKE_SOURCE_DIR}/main/main.c has no line sota_board[] = \"<board>\": without the board name in the image the board cannot update over the network")
endif()
set_source_files_properties(${CORE}/port/fw_esp32.cpp PROPERTIES COMPILE_DEFINITIONS "SOTA_BOARD_ID=\"${SOTA_BOARD_ID}\"")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${CMAKE_SOURCE_DIR}/main/main.c)
