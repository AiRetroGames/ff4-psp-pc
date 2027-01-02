# Final Fantasy IV Complete Collection PC. First the PPSSPP core: sh tools/core.sh (fetches PPSSPP, patches it, builds it in core/). Then: make SDL=<SDL2-devel mingw>/x86_64-w64-mingw32
PP ?= ref/ppsspp
B ?= core
SDL ?= ../sdl/SDL2-2.32.10/x86_64-w64-mingw32
PYTHON ?= python
WINDRES ?= windres
TP = third_party
IM = $(TP)/imgui
CC = ccache gcc -Bnomani/
CXX = ccache g++ -Bnomani/
CFLAGS = -O2 -Wall -Wno-unused-function -Wno-unused-label -Wno-unused-variable -Wno-unused-but-set-variable
CXXFLAGS = -O2 -std=gnu++17 -Wall -Wno-misleading-indentation -Wno-unused-function
INC = -I src -I out -I $(IM) -I $(IM)/backends -I $(TP)/stb -I $(TP)/quickjs -I $(TP)/miniz -I $(SDL)/include/SDL2 -D_GNU_SOURCE -DNDEBUG
PPINC = -I $(PP) -I $(PP)/Common -I $(PP)/ext -I $(PP)/ext/glew -I $(PP)/ext/zlib -I $(PP)/ext/libzip -I $(PP)/ext/zstd/lib -I $(PP)/libretro/libretro-common/include -I $(B)/include -DUNICODE -D_UNICODE -DGLEW_STATIC -DGLEW_NO_GLU -D__LIBRETRO__ -DHAVE_LIBRETRO_VFS -D_XOPEN_SOURCE=700 -D__STDC_CONSTANT_MACROS -DASSETS_DIR='""' -fno-strict-aliasing -w
C = $(TP)/stb/stb_image.c $(TP)/stb/stb_truetype.c $(TP)/miniz/miniz.c $(addprefix $(TP)/quickjs/,quickjs.c libregexp.c libunicode.c dtoa.c cutils.c)
CPP = src/app.cpp src/host.cpp src/fast.cpp src/pieces.cpp src/disc.cpp src/race.cpp src/zrun/run.cpp src/zrun/panel.cpp src/zrun/util.cpp $(addprefix $(IM)/,imgui.cpp imgui_draw.cpp imgui_tables.cpp imgui_widgets.cpp) $(IM)/backends/imgui_impl_sdl2.cpp $(IM)/backends/imgui_impl_opengl3.cpp
OBJ = $(C:%.c=out/w/%.o) $(CPP:%.cpp=out/w/%.o) out/w/src/psp.o out/w/src/look.o
LR = $(filter-out %.d,$(wildcard $(B)/libretro/CMakeFiles/ppsspp_libretro.dir/*.obj $(B)/libretro/CMakeFiles/ppsspp_libretro.dir/libretro-common/*/*.obj))
L = $(B)/lib/lib
A = Core Common snappy cpu_features glew libzip 7zip png17 basis_universal libzstd_static zlib pugixml vma gason udis86 glslang SPIRV MachineIndependent OGLCompiler OSDependent GenericCodeGen spirv-cross-hlsl spirv-cross-glsl spirv-cross-core chdr kirk cityhash sfmt19937 xbrz xxhash libdeflate rcheevos at3_standalone lua aemu_postoffice_client aemu_postoffice_server armips naett ffmpeg
PPLIB = $(LR) -Wl,--start-group $(A:%=$(L)%.a) -Wl,--end-group
SYS = -L$(SDL)/lib -lmingw32 -lSDL2main -lSDL2 -lopengl32 -lglu32 -lwinmm -ldsound -ldinput8 -ldxguid -ldxerr8 -ld2d1 -ldwrite -ld3d11 -lversion -ldbghelp -lshlwapi -lws2_32 -lwinhttp -lsetupapi -limm32 -lm -lkernel32 -luser32 -lgdi32 -lshell32 -lole32 -loleaut32 -luuid -lcomdlg32 -ladvapi32 -lbcrypt
EXE = out/win/Final Fantasy IV Complete Collection.exe
all: out/win/app.done
out/w/src/look.o: src/look.cpp src/look.h src/place.h
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -O3 $(PPINC) -c $< -o $@
out/w/src/psp.o: src/psp.cpp src/psp.h src/look.h
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) $(PPINC) -I $(SDL)/include/SDL2 -c $< -o $@
out/coretest.exe: tests/coretest.cpp out/w/src/psp.o out/w/src/look.o $(B)/lib/libCore.a
	$(CXX) $(CXXFLAGS) -I $(SDL)/include/SDL2 -Dmain=SDL_main -static -o $@ $^ $(PPLIB) $(SYS)
out/w/$(TP)/%.o: CFLAGS += -w
out/w/%.o: %.c
	@mkdir -p $(dir $@)
	$(CC) $(CFLAGS) $(INC) -c $< -o $@
out/w/%.o: %.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) $(INC) -Dmain=SDL_main -c $< -o $@
out/assets.h: tools/assets.py $(wildcard app/*.js app/logic/*.js)
	@mkdir -p out
	$(PYTHON) tools/assets.py $@ out/icon.ico
out/w/src/race.o out/w/src/zrun/run.o out/w/src/zrun/panel.o out/w/src/zrun/util.o: $(wildcard src/*.h src/zrun/*.h)
out/w/src/app.o: out/assets.h src/race.h src/psp.h src/look.h src/host.h src/fast.h src/disc.h
out/w/res.o: out/assets.h tools/win.manifest
	cp tools/win.manifest out/ && printf '1 ICON "icon.ico"\n1 24 "win.manifest"\n' > out/win.rc && cd out && $(WINDRES) win.rc -o w/res.o
out/win/app.done: $(OBJ) out/w/res.o
	@mkdir -p out/win
	$(CXX) -s -static -mwindows -o "$(EXE)" $^ $(PPLIB) $(SYS)
	touch $@
.PHONY: all
